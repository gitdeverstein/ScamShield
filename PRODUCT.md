# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People in Madagascar who have just received a suspicious message, link or QR
code on their phone and want to know what to do before paying or answering.
They are often on a modest phone with a slow or costly connection, and they are
not security experts. The interface is offered in French (default) and English.

## Product Purpose

Hamarino (formerly shown as ScamShield) checks a link, a message, a payment
identifier or a QR image against fixed, explainable rules and returns a verdict,
a risk score, the warning signs found and advice. Success: the person knows
what to do next, and why, without feeling lost or frightened.

## Positioning

Explainable rules rather than an opaque score: every verdict lists the signs
that led to it. It never claims that something is proven safe, and says so when
a link could not be checked.

## Operating Context

One short check at a time, often in a hurry, often right after receiving the
message. The result may be shown to a relative. Community reports and a
moderation console exist for signed-in users and administrators.

## Capabilities and Constraints

- Verdicts: safe, suspicious, dangerous, unknown (link could not be opened).
- Inputs: link, message, UPI identifier, QR image.
- Accounts, history, scam reports, trending campaigns, admin review, API keys.
- Existing stack: Next.js frontend, FastAPI backend.
- UPI and KYC come from the original project (India). Mobile Money (MVola,
  Orange Money, Airtel Money) is planned later; the design must not depend on
  UPI.
- URLs are shown defanged and never as links.

## Brand Commitments

- Product name: Hamarino, Malagasy for "verify". Meaning to be confirmed by a
  native speaker; trademark and domain availability not checked.
- No existing logo or brand guide to respect.
- MIT licence from Parth Agrawal: `LICENSE` and its notice stay.
- Must not: look like a bank or a Mobile Money operator, feel like a game, be
  heavy to load, or be alarmist.

## Evidence on Hand

No testimonials, usage figures, partners or press. None may be invented.

## Product Principles

1. The next action comes with the verdict, before the evidence.
2. Say what was checked and what could not be.
3. Plain words, in French or English.
4. Light enough for a slow connection and a modest phone.
5. Calm: alarm is carried by the facts, not by the tone.

## Accessibility & Inclusion

Verdicts never rely on colour alone. Large touch targets, keyboard access,
readable in bright light and in dark mode. Light and dark themes follow the
device setting.
