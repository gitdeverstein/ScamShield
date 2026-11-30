"""Redact private data before anything is saved to the database."""

from __future__ import annotations

import ipaddress
import re
from urllib.parse import unquote_plus, urlsplit, urlunsplit

REDACTED = "[REDACTED]"

# Web addresses inside free text: http(s) links, and bare domains or IPv4
# addresses that carry a path or a query (the parts that can hold tokens).
TEXT_URL_RE = re.compile(
    r"https?://[^\s<>\"']+"
    r"|(?<![\w@.\-])(?:(?:[\w\-]+\.)+[^\W\d_]{2,}|(?:\d{1,3}\.){3}\d{1,3})"
    r"(?::\d+)?[/?#][^\s<>\"']*",
    re.IGNORECASE,
)

# Ordinary email addresses (the whole address, domain included).
EMAIL_RE = re.compile(r"(?<![\w.+\-])[\w.+\-]+@(?:[\w\-]+\.)+[A-Za-z]{2,}\b")

# name@bank, e.g. ram@okhdfc. Redact first so the name part is not left behind.
UPI_RE = re.compile(r"\b[a-zA-Z0-9._\-]{2,}@[a-zA-Z]{2,}\b")

# The value following a password word. After ":", "=" or " - " the rest of the
# line is hidden (passphrases contain spaces). Otherwise a digit or a symbol
# must appear, so that "your password is expired" stays readable.
_PASSWORD_WORDS = r"(?:password|passwd|pwd|mot\s+de\s+passe|mdp|teny\s+miafina)"  # nosec B105 - words to search for, not a password
_LINK_WORDS = r"(?:is|est|dia)"
_SECRET_CHAR = r"(?=\S*[\d!@#$%^&*_+=])"  # nosec B105 - regex, not a password
PASSWORD_ASSIGNED_RE = re.compile(
    r"(\b" + _PASSWORD_WORDS + r"(?:\s+" + _LINK_WORDS + r"\b)?"
    r"(?:\s*[:=]|\s+-\s)\s*)([^\r\n]+)",
    re.IGNORECASE,
)
PASSWORD_LOOSE_RE = re.compile(
    r"(\b" + _PASSWORD_WORDS + r"\s+(?:" + _LINK_WORDS + r"\s+)?)"
    r"((?:" + _SECRET_CHAR + r"\S+|[^\s.!?]+\s+" + _SECRET_CHAR + r"\S+))",
    re.IGNORECASE,
)

# Malagasy numbers: 0 / +261 / 00261, then 20 (landline) or 3x (mobile) and
# seven more digits, with up to three separator characters between them.
_SEP = r"[\s.\-/_()]{0,3}"
MG_PHONE_RE = re.compile(
    r"(?<![\d+])(?:(?:\+|00)" + _SEP + r"261" + _SEP + r"(?:\(0\)" + _SEP + r")?|0)"
    r"(?:2" + _SEP + r"0|3" + _SEP + r"\d)(?:" + _SEP + r"\d){7}(?!\d)"
)

# 12-19 digits with optional spaces/dashes, e.g. card or identity numbers.
CARD_RE = re.compile(r"\b\d(?:[\s\-]?\d){11,18}\b")

# Indian phone numbers: optional +91, 10 digits starting 6-9, spaces/dashes allowed.
PHONE_RE = re.compile(r"(?<!\w)(?:\+?91[\s\-]?)?[6-9](?:[\s\-]?\d){9}\b")

# Short secret numbers like OTPs: 4-8 digits.
OTP_RE = re.compile(r"\b\d{4,8}\b")

# Words that make a nearby number a secret, whatever it looks like.
_SECRET_NAMES = r"(?:otp|pin|cvv|code|password|mot\s+de\s+passe|mdp|kaody)"  # nosec B105 - words to search for, not a password
SECRET_CONTEXT_RE = re.compile(r"\b" + _SECRET_NAMES + r"\b", re.IGNORECASE)
# "482913 is your OTP": the secret word follows the number closely.
_SECRET_FOLLOWS_RE = re.compile(
    r"^\W{0,3}(?:(?:is|est|as|your|the|votre|le)\s+){0,3}" + _SECRET_NAMES + r"\b",
    re.IGNORECASE,
)
# A code written in two groups, e.g. "482 913".
SPLIT_CODE_RE = re.compile(r"\b\d{3}[\s\-]\d{3}\b")
# How far back, within the same sentence, a secret word still applies.
_CONTEXT_CHARS = 80
_SENTENCE_END_RE = re.compile(r"[.!?\n]")

_CURRENCY_BEFORE_RE = re.compile(
    r"(?:(?:\b(?:rs|inr|mga|ar|usd|eur)\b\.?)|[₹$€])\s*$", re.IGNORECASE
)
_CURRENCY_AFTER_RE = re.compile(
    r"^\s*(?:(?:ar|ariary|mga|fmg|rs|inr|rupees|usd|eur|euros?)\b|[₹$€])",
    re.IGNORECASE,
)
_YEAR_RE = re.compile(r"(?:19|20)\d{2}")

_PATH_TOKEN_MIN = 16
_LONG_NUMBER_RE = re.compile(r"\d{6,}")
# The path part after one of these words is treated as a token.
_TOKEN_PARENTS = {"reset", "token", "verify", "confirm", "activate", "invite"}


def _looks_private(segment: str) -> bool:
    """True for URL parts that are likely tokens, ids, numbers or emails."""
    text = unquote_plus(segment)
    if "@" in text or any(c.isspace() for c in text):
        return True
    if _LONG_NUMBER_RE.search(text) or MG_PHONE_RE.search(text):
        return True
    if len(text) < _PATH_TOKEN_MIN or not any(c.isalpha() for c in text):
        return False
    mixed_case = (
        any(c.isupper() for c in text)
        and any(c.islower() for c in text)
        and not any(c in "-_." for c in text)
    )
    return mixed_case or any(c.isdigit() for c in text)


def _redact_path(path: str) -> str:
    cleaned: list[str] = []
    previous = ""
    for segment in path.split("/"):
        hide = segment and (previous in _TOKEN_PARENTS or _looks_private(segment))
        cleaned.append(REDACTED if hide else segment)
        previous = segment.lower()
    return "/".join(cleaned)


def _is_web_host(netloc: str) -> bool:
    """False when what sits where a host belongs is not a host at all."""
    host = netloc.rsplit("@", 1)[-1]
    if any(c.isspace() for c in host):
        return False
    if host.startswith("["):
        return "]" in host
    host = host.split(":", 1)[0].rstrip(".")
    try:
        ipaddress.ip_address(host)
        return True
    except ValueError:
        pass
    return "." in host and any(c.isalpha() for c in host.rsplit(".", 1)[-1])


def _redact_query(query: str) -> str:
    """Keep parameter names, hide every value."""
    parts: list[str] = []
    for part in query.split("&"):
        name, separator, value = part.partition("=")
        if not separator:
            # A lone value such as "?abcdef" can be a token.
            parts.append(REDACTED if part else part)
            continue
        if _looks_private(name):
            name = REDACTED
        parts.append(f"{name}={REDACTED if value else ''}")
    return "&".join(parts)


def redact_url(url: str) -> str:
    """Hide user info, query values, fragments and token-like path parts.

    The scheme, host and ordinary path words are kept: they are what makes a
    stored scan understandable. A URL that cannot be parsed is hidden whole.
    """
    if not url:
        return url
    has_scheme = "://" in url
    try:
        parsed = urlsplit(url if has_scheme else "//" + url)
        netloc = parsed.netloc
        if not _is_web_host(netloc):
            # Free text typed into the link field: hide all of it.
            return REDACTED
        if "@" in netloc:
            netloc = REDACTED + "@" + netloc.rsplit("@", 1)[1]
        path = _redact_path(parsed.path)
        query = _redact_query(parsed.query) if parsed.query else ""
        fragment = REDACTED if parsed.fragment else ""
        cleaned = urlunsplit((parsed.scheme, netloc, path, query, fragment))
    except ValueError:
        return REDACTED
    return cleaned if has_scheme else cleaned.removeprefix("//")


def _near_secret_word(match: re.Match) -> bool:
    text = match.string
    before = text[max(0, match.start() - _CONTEXT_CHARS) : match.start()]
    sentence = _SENTENCE_END_RE.split(before)[-1]
    return bool(
        SECRET_CONTEXT_RE.search(sentence)
        or _SECRET_FOLLOWS_RE.search(text[match.end() :])
    )


def _redact_short_number(match: re.Match) -> str:
    """Hide a 4-8 digit number unless it is clearly an amount or a year."""
    # A secret word wins over any amount or year appearance.
    if _near_secret_word(match):
        return REDACTED
    text = match.string
    before = text[max(0, match.start() - 8) : match.start()]
    after = text[match.end() : match.end() + 12]
    if _CURRENCY_BEFORE_RE.search(before) or _CURRENCY_AFTER_RE.search(after):
        return match.group(0)
    if _YEAR_RE.fullmatch(match.group(0)):
        return match.group(0)
    return REDACTED


def _redact_split_code(match: re.Match) -> str:
    return REDACTED if _near_secret_word(match) else match.group(0)


def redact_pii(text: str) -> str:
    """Replace secrets and personal identifiers in free text with [REDACTED]."""
    if not text:
        return text
    red = TEXT_URL_RE.sub(lambda m: redact_url(m.group(0)), text)
    red = PASSWORD_ASSIGNED_RE.sub(lambda m: m.group(1) + REDACTED, red)
    red = PASSWORD_LOOSE_RE.sub(lambda m: m.group(1) + REDACTED, red)
    red = EMAIL_RE.sub(REDACTED, red)
    red = UPI_RE.sub(REDACTED, red)
    # Phones before cards: "+91 9876543210" would otherwise look like 12 digits.
    red = MG_PHONE_RE.sub(REDACTED, red)
    red = PHONE_RE.sub(REDACTED, red)
    red = CARD_RE.sub(REDACTED, red)
    red = SPLIT_CODE_RE.sub(_redact_split_code, red)
    red = OTP_RE.sub(_redact_short_number, red)
    return red
