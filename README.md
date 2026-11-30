# Hamarino

**Paste a suspicious link, message, payment ID or QR image. Get the warning signs and what to do, in plain French or English.**

Hamarino ("verify" in Malagasy) is for people who receive a scary "account blocked" text, a too-good prize offer or a QR code from a stranger, and want a second opinion before paying or sharing a code. It is being adapted for Madagascar.

The input is checked against fixed, explainable rules. You get a verdict (`safe`, `suspicious`, `dangerous`, or `unknown` when a link could not be opened), a risk score from 0 to 100 (not shown for `unknown`) and the list of signs found. No AI decides the score: every point comes from a named rule in `backend/app/services/` and `backend/app/rules/`.

> The product was called **ScamShield**. The interface now says Hamarino; folder names, technical identifiers and part of the documentation still say ScamShield. The meaning of the new name has not been confirmed by a native speaker, and its trademark and domain availability have not been checked.

## Disclaimer

Hamarino gives **risk signals, not guarantees**. A "safe" verdict means "no warning signs found": it can never prove that a link, message, payment ID or QR code is safe. A "dangerous" verdict means "many warning signs found": it is not proof of fraud. Always verify through a trusted channel before paying, sharing a code or installing anything.

## Screenshots

![Checker, desktop, light theme](docs/images/hamarino-home-desktop.png)

<img src="docs/images/hamarino-home-mobile-dark.png" alt="Checker on a phone, dark theme" width="300">

## Features

- **Checks** for links, messages, UPI IDs and QR images (`POST /api/scan`, `POST /api/scan/qr`).
- **French and English**: interface with an Fr/En switch (French by default), and French and English scam phrases (plus Hinglish).
- **Result screen** that puts the verdict and what to do before the evidence.
- **Light and dark themes**: follows the device until you use the header switch.
- **Community reports** with duplicate detection, official-domain protection and rate limits.
- **Trending campaigns and search**, built only from admin-approved reports; UPI IDs are masked.
- **Admin moderation queue**: approving a report feeds the `KNOWN_BAD_INDICATOR` rule.
- **Developer API keys** with per-minute and daily limits.
- **Accounts**: argon2 passwords, JWT in an httpOnly SameSite=Lax cookie, login rate limiting.

### Privacy and security

- Before saving a scan, the backend masks secrets and identifiers: link parameters and tokens, passwords, one-time codes, e-mail addresses, Malagasy and Indian phone numbers, card-like numbers, UPI IDs, Wi-Fi passwords in QR codes. Masking relies on patterns: **names and postal addresses are not detected**.
- The fingerprint used to group identical scans (`input_hash`) is keyed with `SECRET_KEY`.
- Page downloads are SSRF-protected: only public addresses, redirects re-validated, DNS-rebinding pinning, 1 MB and 5 s limits.
- Partial campaign searches cannot reveal a masked UPI ID.
- Security headers, empty CORS allow-list by default, body size limits, generic errors with an ID, JSON request logs without request bodies.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16.4 (App Router, TypeScript), React 19; `/api/*` is rewritten to the backend |
| Backend | Python 3.12, FastAPI, Uvicorn, SQLAlchemy 2, Alembic |
| Database | SQLite for local development; PostgreSQL 16 in Docker Compose |
| Rate limits | In memory, or Redis when `REDIS_URL` is set |
| QR and images | OpenCV (headless), Pillow, NumPy |
| Domain age | RDAP (`rdap.org`), cached |
| Tests | pytest, Vitest and Testing Library |

## How it works

1. The browser talks only to Next.js, which forwards `/api/*` to the backend.
2. The backend identifies the caller (login cookie, `X-API-Key` or IP address) and applies the rate limit.
3. Text analyzers run first (link, message and UPI rules).
4. For a link, the page is fetched safely and the domain age is looked up.
5. Rules found are added up, with combination bonuses, capped at 100: 0–30 `safe`, 31–60 `suspicious`, 61+ `dangerous`. If the page could not be opened and the result would be `safe`, it is `unknown`.
6. The scan is saved with private data masked.

**Languages in the API:** text is stored in English and translated in the response, according to the `?lang=fr|en` parameter, then the `Accept-Language` header, otherwise English.

Details: [architecture](docs/architecture.md), [scoring rules](docs/scoring.md), [threat model](docs/threat-model.md), [adding rules](docs/contributing-rules.md), [product](PRODUCT.md), [design system](DESIGN.md).

## Run it locally (Windows, PowerShell)

Requirements: Python 3.12 and Node.js (CI uses Node 24).

### Backend, from `backend/`

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt -r requirements-dev.txt

# Random key, 32 characters or more. Keep the same one to stay logged in.
$env:SECRET_KEY = -join ((48..57+65..90+97..122) | Get-Random -Count 48 | ForEach-Object {[char]$_})

# Creates or upgrades the database. Required again after pulling new migrations.
.venv\Scripts\python.exe -m alembic upgrade head

.venv\Scripts\python.exe -m uvicorn app.main:app --reload --no-proxy-headers
```

The API listens on `http://127.0.0.1:8000`. Helper scripts are in `backend/scripts/`: `setup_dev.ps1`, `run_backend.ps1`, `test.ps1`, `migrate.ps1`.

### Frontend, from `frontend/`

```powershell
npm ci
npm run dev                  # development
# or: npm run build; npm start
```

Open `http://127.0.0.1:3000`. `BACKEND_URL` is read when the site is **built**.

### First administrator

There is no default account. From `backend/`, with `SECRET_KEY` set:

```powershell
.venv\Scripts\python.exe scripts\create_admin.py admin@example.com
```

### Docker Compose

See [the Docker guide](docs/docker.md).

## Tests and checks

```powershell
# from backend/
.venv\Scripts\python.exe -m pytest
.venv\Scripts\python.exe scripts\validate_rules.py
.venv\Scripts\python.exe scripts\evaluate.py
.venv\Scripts\python.exe -m bandit -q -r app
.venv\Scripts\python.exe -m pip_audit -r requirements.txt

# from frontend/
npm test
npm run lint
npm run build
npm audit --omit=dev
```

> Never point `TEST_DATABASE_URL` at a real database: the tests drop and recreate every table.

Last local run (30 November 2026, Windows, SQLite): 435 backend tests and 69 frontend tests passed; no known vulnerability in runtime dependencies; `bandit` reported 9 low-severity notices; `npm audit` reported 7 moderate alerts in development tooling. Docker, PostgreSQL, Redis and CI have **not** been run with the current code.

## Deployment

The project has not been deployed. The suggested setup is one server running Docker Compose, with a reverse proxy (for example Caddy) in front of the frontend for HTTPS. The proxy is **not** included yet. Before going public:

- set a stable `SECRET_KEY`, `ENVIRONMENT=production` and `COOKIE_SECURE=true`;
- set `TRUST_PROXY=true` **only** behind a proxy that overwrites or appends `X-Forwarded-For`, and stop publishing port 3000 directly. Without it, all anonymous visitors share one rate limit;
- block the server's outgoing traffic to internal networks;
- back up the database and test a restore.

## Limitations

- **Heuristics, not proof.** Rules miss scams and can flag honest messages.
- **French detection is incomplete.** Fake parcel fees, fake fines, "update your health card" and "Mum, my phone is broken" messages can still be rated `safe`.
- **No Malagasy** yet.
- **Still shaped by its Indian origin:** UPI IDs and KYC wording. Mobile Money (MVola, Orange Money, Airtel Money) is planned, not built.
- **No OCR**, and no way yet to delete or export scans or accounts.
- **No full Public Suffix List:** common two-part suffixes are handled, others such as `github.io` are not.
- **Domain age** is not available for every registry.
- Community data stays invisible until an administrator approves it.

## Origin and licence

Based on [ScamShield by Parth Agrawal](https://github.com/Parth3238/scamshield), under the [MIT licence](LICENSE). The licence and its copyright notice must be kept.
