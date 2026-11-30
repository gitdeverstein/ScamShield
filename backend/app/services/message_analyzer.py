"""Rule-based message scam analyzer. No network calls."""

from __future__ import annotations

import re
import unicodedata
from functools import lru_cache

from app.models.finding import Finding
from app.rules.message_patterns import (
    ACCOUNT_THREAT_PATTERNS,
    AUTHORITY_PATTERNS,
    NEGATION_PATTERNS,
    REMOTE_APPS,
    REWARD_PATTERNS,
    SECRET_REQUEST_VERBS,
    SECRET_WORDS,
    SHORTENER_DOMAINS,
    URGENCY_PATTERNS,
)

URL_RE = re.compile(r"https?://[^\s,;()<>\"']+", re.IGNORECASE)
BARE_DOMAIN_RE = re.compile(
    r"\b(?:[a-z0-9-]+\.)+(?:com|in|co\.in|org|net|xyz|top|click|ly|io|me|info|biz|online|site|store|app|link|mg|fr)\b(?:/[^\s,;()<>\"']*)?",
    re.IGNORECASE,
)


def fold(text: str) -> str:
    """Lowercase, without accents, with straight apostrophes.

    French is often typed without accents ("immediatement"), so both the
    message and the phrases are compared in this form.
    """
    decomposed = unicodedata.normalize("NFD", (text or "").lower())
    plain = "".join(c for c in decomposed if not unicodedata.combining(c))
    return plain.replace("’", "'")


def normalize_text(text: str) -> str:
    """Fold case and accents, and collapse whitespace."""
    return re.sub(r"\s+", " ", fold(text)).strip()


def _contains_any(normalized: str, phrases: list[str]) -> bool:
    for p in phrases:
        if re.search(r"\b" + re.escape(fold(p)) + r"\b", normalized):
            return True
    return False


def extract_urls(text: str) -> list[str]:
    """Find up to 3 unique URLs: http(s) links and bare domains like bit.ly/abc."""
    if not text:
        return []
    http_hits: list[tuple[int, str]] = []
    for m in URL_RE.finditer(text):
        u = m.group(0).strip().rstrip(".,!?:;)'\"")
        if u:
            http_hits.append((m.start(), u))
    http_spans = [(m.start(), m.end()) for m in URL_RE.finditer(text)]

    def _inside_http(pos: int) -> bool:
        return any(s <= pos < e for s, e in http_spans)

    bare_hits: list[tuple[int, str]] = []
    for m in BARE_DOMAIN_RE.finditer(text):
        if _inside_http(m.start()):
            continue
        u = m.group(0).strip().rstrip(".,!?:;)'\"")
        if u:
            bare_hits.append((m.start(), u))

    ordered = sorted(http_hits + bare_hits, key=lambda x: x[0])
    found: list[str] = []
    seen: set[str] = set()
    for _, u in ordered:
        key = u.lower()
        if key in seen:
            continue
        seen.add(key)
        found.append(u)
        if len(found) >= 3:
            break
    return found


def check_urgency(norm: str) -> Finding | None:
    if _contains_any(norm, URGENCY_PATTERNS):
        return Finding(
            "URGENCY_LANGUAGE",
            10,
            "This message pressures you to act fast, which scammers do to stop you from thinking.",
        )
    return None


def check_account_threat(norm: str) -> Finding | None:
    if _contains_any(norm, ACCOUNT_THREAT_PATTERNS):
        return Finding(
            "ACCOUNT_THREAT",
            20,
            "This message threatens that your account or KYC will be blocked, which scammers use to scare you.",
        )
    # Flexible: "account will be blocked" with filler words.
    if re.search(r"\baccount\b.{0,25}\b(blocked|suspended|closed)\b", norm):
        return Finding(
            "ACCOUNT_THREAT",
            20,
            "This message threatens that your account or KYC will be blocked, which scammers use to scare you.",
        )
    # French: "votre compte sera bloqué", "compte momentanément suspendu".
    if re.search(
        r"\bcompte\b.{0,40}\b(?:bloque|suspendu|desactive|ferme|cloture)e?\b", norm
    ):
        return Finding(
            "ACCOUNT_THREAT",
            20,
            "This message threatens that your account or KYC will be blocked, which scammers use to scare you.",
        )
    if re.search(r"\bkhata\b.{0,25}\b(band|blocked|closed)\b", norm):
        return Finding(
            "ACCOUNT_THREAT",
            20,
            "This message threatens that your account or KYC will be blocked, which scammers use to scare you.",
        )
    if re.search(r"\bkyc\b.{0,25}\b(pending|expired|blocked|suspended|closed)\b", norm):
        return Finding(
            "ACCOUNT_THREAT",
            20,
            "This message threatens that your account or KYC will be blocked, which scammers use to scare you.",
        )
    return None


def check_reward_bait(norm: str) -> Finding | None:
    if _contains_any(norm, REWARD_PATTERNS):
        return Finding(
            "REWARD_BAIT",
            20,
            "This message promises a prize or reward, which scammers use to tempt you.",
        )
    return None


# Words allowed between a negation and the verb it negates, as in
# "never ask you to share" or "do not under any circumstances send".
# Anything else (another verb, "delay", "and", punctuation) breaks the link,
# so "do not delay, share your OTP" is still reported.
NEGATION_FILLERS = [
    "ever", "ask", "asks", "asked", "asking", "call", "calls", "need", "needs",
    "required", "want", "wants", "will", "would", "should", "to", "you", "us",
    "me", "your", "my", "our", "the", "this", "it", "anyone", "anybody",
    "someone", "please", "kindly", "under", "any", "circumstances", "or",
    "disclose", "reveal", "forward", "reply", "with", "email", "text",
    "message", "ever", "kisi", "ko", "bhi",
]
MAX_NEGATION_FILLERS = 7
_SECRET_DISTANCE = 30
# "If you do not share your OTP..." is a threat, not a warning.
_CONDITION_RE = re.compile(r"\b(?:if you|si vous|si tu) $")
# French wraps the verb: "ne partagez pas", "n'envoyez jamais", "nous ne
# demandons jamais d'envoyer". The negation is searched just before the verb,
# and only the words listed here may stand in between.
_FRENCH_NEGATION_RE = re.compile(
    r"(?:\bne |\bn'|\bjamais )"
    r"(?:(?:pas|jamais|surtout|plus|de|a|vous|te|toi|le|la|les|me|nous|lui|leur"
    r"|y|en|devez|doit|faut|demande|demandons|demandent|demandera|demanderons"
    r"|demanderont)\b ?|l'|d')*$"
)


def _alternation(words: list[str]) -> str:
    return "|".join(re.escape(fold(w)) for w in words)


@lru_cache(maxsize=1)
def _secret_patterns() -> tuple[re.Pattern, re.Pattern, re.Pattern]:
    """Compiled (request verb, secret word, negation-before-verb) patterns."""
    verb = re.compile(r"\b(?:%s)\b" % _alternation(SECRET_REQUEST_VERBS))
    secret = re.compile(r"\b(?:%s)\b" % _alternation(SECRET_WORDS))
    # Other request verbs and secret words may sit in the gap too:
    # "never share your OTP or give your PIN".
    fillers = _alternation(NEGATION_FILLERS + SECRET_WORDS + SECRET_REQUEST_VERBS)
    negated = re.compile(
        r"\b(?:%s)(?:,? (?:%s)\b,?){0,%d} $"
        % (_alternation(NEGATION_PATTERNS), fillers, MAX_NEGATION_FILLERS)
    )
    return verb, secret, negated


def check_asks_for_secret(norm: str) -> Finding | None:
    """Flag a request verb near a secret word, unless that verb is negated."""
    norm = fold(norm)
    verb_re, secret_re, negated_re = _secret_patterns()
    secrets = [m.span() for m in secret_re.finditer(norm)]
    for verb in verb_re.finditer(norm):
        near = any(
            0 <= start - verb.end() <= _SECRET_DISTANCE
            or 0 <= verb.start() - end <= _SECRET_DISTANCE
            for start, end in secrets
        )
        if not near:
            continue
        before = norm[: verb.start()]
        negation = negated_re.search(before) or _FRENCH_NEGATION_RE.search(before)
        if negation is None or _CONDITION_RE.search(norm[: negation.start()]):
            return Finding(
                "ASKS_FOR_SECRET",
                35,
                "This message asks you to share your OTP, PIN, CVV or password. Real banks never ask for these.",
            )
    return None


def check_install_app(norm: str) -> Finding | None:
    if re.search(r"\bapk\b", norm):
        return Finding(
            "ASKS_TO_INSTALL_APP",
            30,
            "This message asks you to install an app or file that can let scammers control your phone.",
        )
    apps = "|".join(re.escape(a.lower()) for a in REMOTE_APPS)
    verbs = r"(?:install|download|installez|installer|telechargez|telecharger)"
    if re.search(r"\b%s\b.{0,30}\b(?:%s)\b" % (verbs, apps), norm) or re.search(
        r"\b(?:%s)\b.{0,30}\b%s\b" % (apps, verbs), norm
    ):
        return Finding(
            "ASKS_TO_INSTALL_APP",
            30,
            "This message asks you to install an app or file that can let scammers control your phone.",
        )
    return None


def check_money_back_trick(norm: str) -> Finding | None:
    if re.search(r"\bsent\s+money\s+by\s+mistake\b", norm):
        return Finding(
            "MONEY_BACK_TRICK",
            30,
            "This message tricks you into returning money or entering your UPI PIN. You never need a PIN to receive money.",
        )
    if re.search(r"\bgalti\s+se\s+(?:paise|paisa|money)\b", norm):
        return Finding(
            "MONEY_BACK_TRICK",
            30,
            "This message tricks you into returning money or entering your UPI PIN. You never need a PIN to receive money.",
        )
    # French: money "sent by mistake", or a secret code asked to "receive".
    if re.search(
        r"\b(?:envoye|transfere|verse|depose)e?\b.{0,40}\bpar erreur\b", norm
    ) or re.search(r"\bpar erreur\b.{0,40}\b(?:renvoy|retourn|rembours)", norm):
        return Finding(
            "MONEY_BACK_TRICK",
            30,
            "This message tricks you into returning money or entering your UPI PIN. You never need a PIN to receive money.",
        )
    french_code = r"\bcode (?:secret|pin|confidentiel)\b"
    if (
        re.search(french_code + r".{0,60}\brecevoir\b", norm)
        or re.search(r"\brecevoir\b.{0,60}" + french_code, norm)
    ) and not re.search(r"\bne\b|\bn'|\bjamais\b", norm):
        return Finding(
            "MONEY_BACK_TRICK",
            30,
            "This message tricks you into returning money or entering your UPI PIN. You never need a PIN to receive money.",
        )
    if "upi pin" in norm and "receive" in norm:
        return Finding(
            "MONEY_BACK_TRICK",
            30,
            "This message tricks you into returning money or entering your UPI PIN. You never need a PIN to receive money.",
        )
    if "collect request" in norm and re.search(
        r"\b(approve|accept|authorize|authorise)\b", norm
    ):
        return Finding(
            "MONEY_BACK_TRICK",
            30,
            "This message tricks you into returning money or entering your UPI PIN. You never need a PIN to receive money.",
        )
    return None


def check_authority(norm: str) -> Finding | None:
    if _contains_any(norm, AUTHORITY_PATTERNS):
        return Finding(
            "AUTHORITY_IMPERSONATION",
            25,
            "This message pretends to be from the police or another authority to frighten you.",
        )
    return None


def check_short_link(norm: str) -> Finding | None:
    if _contains_any(norm, SHORTENER_DOMAINS):
        return Finding(
            "SHORT_LINK",
            10,
            "This message uses a shortened link that hides the real website address.",
        )
    return None


def analyze_message(text: str) -> list[Finding]:
    """Analyze message text. Returns findings, highest severity handled by scoring."""
    norm = normalize_text(text)
    if not norm:
        return []
    findings: list[Finding] = []
    for f in (
        check_urgency(norm),
        check_account_threat(norm),
        check_reward_bait(norm),
        check_asks_for_secret(norm),
        check_install_app(norm),
        check_money_back_trick(norm),
        check_authority(norm),
        check_short_link(norm),
    ):
        if f is not None:
            findings.append(f)
    return findings
