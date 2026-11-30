"""Regression tests for privacy and security fixes.

All numbers, names and tokens below are made up.
"""

from __future__ import annotations

import hashlib
import io

import pytest
import qrcode
from fastapi.testclient import TestClient
from PIL import Image

from app.api.routes_scan import (
    AGE_UNKNOWN_NOTE,
    UNVERIFIED_SUMMARY,
    get_age_lookup,
    get_fetch_function,
)
from app.core.database import get_db
from app.core.security import hash_password
from app.main import app
from app.models.db_models import Scan, User
from app.services import qr_decoder
from app.services.message_analyzer import analyze_message, extract_urls
from app.services.redact import redact_pii, redact_url
from app.services.safe_fetch import BlockedURLError, FetchResult, validate_url
from app.services.url_analyzer import get_registered_domain
from tests.db_helper import make_test_engine, make_testing_session

SECRET_URL = (
    "https://user:hunter2@shop.example.com/reset/9f8a7b6c5d4e3f2a1b0c"
    "?token=abc123&u=jean#s=zzz"
)


def _ok_fetch(url: str) -> FetchResult:
    return FetchResult(final_url=url, status_code=200, redirect_chain=[url], body="ok")


def _failing_fetch(url: str) -> FetchResult:
    raise BlockedURLError("blocked in test")


@pytest.fixture()
def test_db():
    engine = make_test_engine()
    session_factory = make_testing_session(engine)

    def _override():
        db = session_factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override
    app.dependency_overrides[get_fetch_function] = lambda: _ok_fetch
    try:
        yield session_factory
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def _stored(session_factory) -> Scan:
    db = session_factory()
    try:
        return db.query(Scan).one()
    finally:
        db.close()


def _qr_upload(text: str) -> dict:
    buffer = io.BytesIO()
    qrcode.make(text).save(buffer, format="PNG")
    return {"file": ("qr.png", buffer.getvalue(), "image/png")}


# --- asking for a secret ---


@pytest.mark.parametrize(
    "text",
    [
        "Do not delay, share your OTP now",
        "Never miss out! Send OTP to claim",
        "Don't wait and send your PIN today",
        "Never share your OTP. Now send the OTP to our agent",
        "Share your password immediately",
    ],
)
def test_unrelated_negation_does_not_hide_a_secret_request(text):
    assert "ASKS_FOR_SECRET" in {f.rule_code for f in analyze_message(text)}


@pytest.mark.parametrize(
    "text",
    [
        "Never share your OTP with anyone",
        "Your OTP is for you only. Do not share it",
        "Don’t share your PIN or password",
        "We will never ask you to share your OTP",
        "Bank never calls to ask you to share your CVV",
        "Do not under any circumstances give your PIN",
        "OTP kisi ko mat batao",
        "Never share your OTP or give your PIN",
    ],
)
def test_real_warnings_stay_quiet(text):
    assert "ASKS_FOR_SECRET" not in {f.rule_code for f in analyze_message(text)}


# --- redaction ---


@pytest.mark.parametrize(
    "number",
    [
        "0340000000",
        "034 00 000 00",
        "032-00-000-00",
        "+261 34 00 000 00",
        "+261340000000",
        "00261 33 00 000 00",
        "020 22 000 00",
    ],
)
def test_redacts_malagasy_numbers_completely(number):
    assert redact_pii(f"Antsoy {number} azafady") == "Antsoy [REDACTED] azafady"


@pytest.mark.parametrize(
    "text",
    [
        "Envoyez 20000 Ar avant 2026",
        "Frais de 5000 MGA",
        "Pay Rs 2500 today",
        "Pay Rs.2500 today",
        "Solde 1 250 000 Ar",
    ],
)
def test_keeps_amounts_and_years(text):
    assert redact_pii(text) == text


@pytest.mark.parametrize(
    "text, secret",
    [
        ("code secret: 1234", "1234"),
        ("Votre code est 2026", "2026"),
        ("OTP 4821", "4821"),
        ("mot de passe Abc123!x", "Abc123!x"),
        ("password: letmein", "letmein"),
        ("mon mail jean.dupont@example.com", "example.com"),
    ],
)
def test_redacts_secrets(text, secret):
    assert secret not in redact_pii(text)


def test_password_sentence_stays_readable():
    text = "Your password is expired"
    assert redact_pii(text) == text


def test_redact_url_hides_private_parts_only():
    cleaned = redact_url(SECRET_URL)
    for secret in ("hunter2", "9f8a7b6c5d4e3f2a1b0c", "abc123", "jean", "zzz"):
        assert secret not in cleaned
    assert cleaned.startswith("https://[REDACTED]@shop.example.com/reset/")
    assert "token=[REDACTED]" in cleaned


def test_redact_url_leaves_plain_addresses_alone():
    for url in ("https://example.com/login", "example.com/offres", "http://a.co.mg/"):
        assert redact_url(url) == url


def test_redact_pii_cleans_links_inside_messages():
    red = redact_pii(
        "Voir https://x.example.com/p?session=SECRETVALUE et bit.ly/a?k=PRIVATE"
    )
    assert "SECRETVALUE" not in red
    assert "PRIVATE" not in red
    assert "x.example.com" in red


# --- what gets stored ---


def test_url_scan_stores_no_token(test_db):
    client = TestClient(app)
    r = client.post("/api/scan", json={"type": "url", "input": SECRET_URL})
    assert r.status_code == 200
    row = _stored(test_db)
    saved = row.raw_input + " ".join(row.redirect_chain)
    for secret in ("hunter2", "abc123", "jean", "zzz"):
        assert secret not in saved
    # The person who submitted the link still sees the real chain.
    assert r.json()["redirect_chain"] == [SECRET_URL]
    stored_view = client.get(f"/api/scan/{r.json()['scan_id']}").text
    assert "hunter2" not in stored_view


def test_qr_url_stores_no_token_and_checks_domain_age(test_db):
    app.dependency_overrides[get_age_lookup] = lambda: (lambda domain: 3)
    r = TestClient(app).post("/api/scan/qr", files=_qr_upload(SECRET_URL))
    assert r.status_code == 200, r.text
    assert "DOMAIN_VERY_NEW" in {f["rule_code"] for f in r.json()["findings"]}
    row = _stored(test_db)
    assert "abc123" not in row.raw_input + " ".join(row.redirect_chain)


@pytest.mark.parametrize("route", ["url", "qr"])
def test_unopened_link_is_never_presented_as_safe(test_db, route):
    app.dependency_overrides[get_fetch_function] = lambda: _failing_fetch
    client = TestClient(app)
    url = "https://example.com/"
    if route == "url":
        r = client.post("/api/scan", json={"type": "url", "input": url})
    else:
        r = client.post("/api/scan/qr", files=_qr_upload(url))
    body = r.json()
    assert body["verdict"] == "unknown"
    assert body["summary"] == UNVERIFIED_SUMMARY
    assert AGE_UNKNOWN_NOTE in body["notes"]
    row = _stored(test_db)
    assert (row.verdict, row.summary) == ("unknown", UNVERIFIED_SUMMARY)


def test_unopened_link_with_warning_signs_keeps_its_verdict(test_db):
    app.dependency_overrides[get_fetch_function] = lambda: _failing_fetch
    app.dependency_overrides[get_age_lookup] = lambda: (lambda domain: 3)
    r = TestClient(app).post(
        "/api/scan",
        json={"type": "url", "input": "http://paytm-refund.example.xyz/claim"},
    )
    assert r.json()["verdict"] in ("suspicious", "dangerous")


def test_input_hash_is_keyed(test_db):
    number = "0340000000"
    TestClient(app).post("/api/scan", json={"type": "upi", "input": number})
    plain = hashlib.sha256(number.encode("utf-8")).hexdigest()
    assert _stored(test_db).input_hash not in (plain, "")


def test_non_link_qr_keeps_the_normal_summary(test_db):
    r = TestClient(app).post("/api/scan/qr", files=_qr_upload("See you at dinner"))
    assert r.json()["summary"] != UNVERIFIED_SUMMARY


# --- network and parsing ---


@pytest.mark.parametrize(
    "url",
    [
        "http://100.64.0.1/",
        "http://100.100.100.200/latest/meta-data/",
        "http://[fec0::1]/",
    ],
)
def test_non_public_addresses_are_blocked(url):
    with pytest.raises(BlockedURLError):
        validate_url(url)


def test_hostname_resolving_to_shared_space_is_blocked():
    with pytest.raises(BlockedURLError):
        validate_url("http://meta.example.com/", resolver=lambda h: ["100.100.100.200"])


def test_mg_domains_are_found_and_split_correctly():
    assert extract_urls("Jereo mvola-bonus.mg sy gift.co.mg/x") == [
        "mvola-bonus.mg",
        "gift.co.mg/x",
    ]
    assert get_registered_domain("a.b.evil.co.mg") == "evil.co.mg"


def test_oversized_image_is_rejected_before_decoding(monkeypatch):
    buffer = io.BytesIO()
    Image.new("RGB", (12, 12)).save(buffer, format="PNG")

    def _must_not_load(self, *args, **kwargs):
        raise AssertionError("pixels were decompressed")

    monkeypatch.setattr(qr_decoder, "MAX_IMAGE_PIXELS", 100)
    monkeypatch.setattr("PIL.PngImagePlugin.PngImageFile.load", _must_not_load)
    with pytest.raises(qr_decoder.InvalidImageError, match="bad dimensions"):
        qr_decoder.decode_qr(buffer.getvalue())


# --- cases found by the security review ---


@pytest.mark.parametrize(
    "text",
    [
        "Never disclose or share your OTP with anyone.",
        "Please do not forward or send your PIN to anyone.",
        "Do not reply with your OTP or share it.",
        "Don't ever, ever share your OTP.",
        "We will never email you to ask you to send your password.",
    ],
)
def test_longer_warnings_stay_quiet(text):
    assert "ASKS_FOR_SECRET" not in {f.rule_code for f in analyze_message(text)}


@pytest.mark.parametrize(
    "text",
    [
        "If you do not share your OTP your account will be closed",
        "If you don't send the OTP now you lose your money",
    ],
)
def test_conditional_threats_are_flagged(text):
    assert "ASKS_FOR_SECRET" in {f.rule_code for f in analyze_message(text)}


@pytest.mark.parametrize(
    "text, secret",
    [
        ("password is: Soa2024!", "Soa2024"),
        ("Mon mot de passe est : Soa2024!", "Soa2024"),
        ("teny miafina dia Soa2024", "Soa2024"),
        ("pwd - Soa2024", "Soa2024"),
        ("password is Soa 2024x", "2024x"),
        ("password: correct horse battery", "battery"),
        ("pin 1234 Ar", "1234"),
        ("code 482913 ar", "482913"),
        ("OTP: $482913", "482913"),
        ("Rs 482913 is your OTP", "482913"),
        ("OTP 482913 euros", "482913"),
        ("pin: 4821 Ar 5000", "4821"),
        ("the pin of my new bank card for mobile money is 2024", "2024"),
        ("OTP 482 913", "482 913"),
        ("your OTP is 482-913", "482-913"),
        ("034  00  000  00", "000"),
        ("(034) 00 000 00", "000"),
        ("034/00/000/00", "000"),
        ("034_00_000_00", "000"),
        ("tel0340000000", "0340000000"),
        ("+261 - 34 00 000 00", "000"),
        ("034 - 00 - 000 - 00", "000"),
        ("see 192.168.10.4/reset?token=SECRETtok", "SECRETtok"),
        ("go to évil.mg/r?token=SECRETtok", "SECRETtok"),
        ("open my_site.exemple.mg/r?token=SECRETtok", "SECRETtok"),
    ],
)
def test_review_redaction_cases(text, secret):
    assert secret not in redact_pii(text)


@pytest.mark.parametrize(
    "url, secret",
    [
        ("http://example.mg/u/034-00-000-00", "034-00"),
        ("http://example.mg/u/034%2000%20000%2000", "034"),
        ("http://example.mg/reset/AbCdEfGhIjKlMnOpQrSt", "AbCdEf"),
        ("http://example.mg/reset/Ab3-dE9fG", "Ab3-dE9fG"),
        ("http://example.mg/p?SECRETtok", "SECRETtok"),
        ("http://example.mg/p?x@y.mg=1", "x@y.mg"),
        ("https://my password is Soa2024!", "Soa2024"),
        ("https://0340000000", "0340000000"),
    ],
)
def test_review_url_cases(url, secret):
    assert secret not in redact_url(url)


@pytest.mark.parametrize(
    "kind, text, secret",
    [
        ("upi", "rabe@okbank password Soa2024! tel 0340000000", "soa2024"),
        ("upi", "send to @ 0340000000 otp 482913", "482913"),
        ("url", "my password is Soa2024!", "Soa2024"),
        ("url", "0340000000", "0340000000"),
    ],
)
def test_free_text_in_typed_fields_is_not_stored(test_db, kind, text, secret):
    app.dependency_overrides[get_fetch_function] = lambda: _failing_fetch
    r = TestClient(app).post("/api/scan", json={"type": kind, "input": text})
    assert r.status_code == 200, r.text
    row = _stored(test_db)
    assert secret not in row.raw_input + " ".join(row.redirect_chain)


@pytest.mark.parametrize(
    "payload, secrets",
    [
        ("upi://pay?pa=rabe.rakoto%40okbank&pn=Rakoto", ["rabe.rakoto"]),
        (
            "upi://mandate?pa=rabe.rakoto%40okbank&tn=tel%20034%2000%20000%2000",
            ["rabe.rakoto", "000 00"],
        ),
        ("upi://pay?pa=ab%40okbank&tn=034+00+000+00", ["000"]),
        (
            "upi://pay?pa=ab%40okbank"
            "&pn=Paytm%20Rabe%200340000000%20rabe%40exemple.mg",
            ["0340000000", "rabe@exemple"],
        ),
        ("WIFI:T:WPA;S:Maison;P:Soa2024secret;;", ["Soa2024secret"]),
    ],
)
def test_qr_payloads_are_stored_without_private_data(test_db, payload, secrets):
    r = TestClient(app).post("/api/scan/qr", files=_qr_upload(payload))
    assert r.status_code == 200, r.text
    db = test_db()
    try:
        row = db.query(Scan).one()
        saved = row.raw_input + " ".join(f.explanation for f in row.findings)
    finally:
        db.close()
    for secret in secrets:
        assert secret not in saved


@pytest.mark.parametrize(
    "kind, text",
    [
        ("url", "http://[abc"),
        ("message", "URGENT share your OTP http://[1]"),
        ("url", "https://rabe:Soa2024@exemple＃.mg/x"),
        ("qr", "http://[abc"),
    ],
)
def test_malformed_links_do_not_crash(test_db, kind, text):
    app.dependency_overrides[get_fetch_function] = lambda: _failing_fetch
    client = TestClient(app, raise_server_exceptions=False)
    if kind == "qr":
        r = client.post("/api/scan/qr", files=_qr_upload(text))
    else:
        r = client.post("/api/scan", json={"type": kind, "input": text})
    assert r.status_code == 200, r.text
    assert "MALFORMED_URL" in {f["rule_code"] for f in r.json()["findings"]}
    assert "Soa2024" not in _stored(test_db).raw_input


def test_every_forwarded_header_line_is_read(test_db, monkeypatch):
    monkeypatch.setenv("TRUST_PROXY", "true")
    client = TestClient(app)

    def scan(forged):
        return client.post(
            "/api/scan",
            json={"type": "message", "input": "See you at dinner"},
            headers=[("X-Forwarded-For", forged), ("X-Forwarded-For", "9.9.9.9")],
        ).status_code

    for i in range(10):
        assert scan(f"1.1.1.{i}") == 200
    assert scan("2.2.2.2") == 429


# --- community search and client identity ---


def test_search_cannot_reveal_a_masked_upi_id(test_db):
    password = "pw-for-tests-123"
    db = test_db()
    db.add(
        User(
            email="admin@example.com",
            password_hash=hash_password(password),
            role="admin",
            is_active=True,
        )
    )
    db.commit()
    db.close()
    admin = TestClient(app)
    login = admin.post(
        "/api/auth/login", json={"email": "admin@example.com", "password": password}
    )
    assert login.status_code == 200
    anon = TestClient(app)
    report = anon.post(
        "/api/reports",
        json={
            "scam_type": "upi_fraud",
            "content": "Asked me to pay in advance.",
            "target": "secretname@fakepay",
        },
    )
    admin.post(f"/api/admin/reports/{report.json()['report_id']}/approve")

    def search(q):
        return anon.get("/api/campaigns/search", params={"q": q}).json()

    for probe in ("secret", "tname", "name@fake", "ecretname@fakepay"):
        assert search(probe) == [], probe
    assert len(search("secretname@fakepay")) == 1
    assert len(search("fakepay")) == 1


def test_trusted_proxy_uses_the_last_forwarded_address(test_db, monkeypatch):
    monkeypatch.setenv("TRUST_PROXY", "true")
    client = TestClient(app)

    def scan(forwarded):
        return client.post(
            "/api/scan",
            json={"type": "message", "input": "See you at dinner"},
            headers={"X-Forwarded-For": forwarded},
        ).status_code

    # Changing the client-controlled first entry must not reset the limit.
    for i in range(10):
        assert scan(f"1.1.1.{i}, 9.9.9.9") == 200
    assert scan("2.2.2.2, 9.9.9.9") == 429
    assert scan("2.2.2.2, 8.8.8.8") == 200
