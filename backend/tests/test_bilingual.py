"""French detection and French/English API output. All data is made up."""

from __future__ import annotations

import re
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.api.routes_scan import get_age_lookup, get_fetch_function
from app.core.database import get_db
from app.i18n import FINDINGS_FR, TEXTS_FR, campaign_title, explain, pick_language
from app.main import app
from app.models.db_models import ScanFinding
from app.rules.combos import COMBOS
from app.services.message_analyzer import analyze_message
from app.services.safe_fetch import FetchResult
from app.services.scoring import SUMMARIES, calculate_score
from tests.db_helper import make_test_engine, make_testing_session

APP_DIR = Path(__file__).resolve().parents[1] / "app"
FRENCH = {"Accept-Language": "fr"}


def _codes(text: str) -> set[str]:
    return {f.rule_code for f in analyze_message(text)}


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
    app.dependency_overrides[get_fetch_function] = lambda: (
        lambda url: FetchResult(
            final_url=url, status_code=200, redirect_chain=[url], body="ok"
        )
    )
    try:
        yield session_factory
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


# --- French detection ---


@pytest.mark.parametrize(
    "text, rule",
    [
        ("URGENT : répondez immédiatement", "URGENCY_LANGUAGE"),
        ("Repondez immediatement", "URGENCY_LANGUAGE"),
        ("Votre compte sera bloqué ce soir", "ACCOUNT_THREAT"),
        ("Compte suspendu, agissez", "ACCOUNT_THREAT"),
        ("Félicitations, vous avez gagné à la loterie", "REWARD_BAIT"),
        ("Envoyez-nous votre code secret pour valider", "ASKS_FOR_SECRET"),
        ("Communiquez le code de confirmation reçu", "ASKS_FOR_SECRET"),
        ("N’hésitez pas à envoyer votre mot de passe", "ASKS_FOR_SECRET"),
        ("Ne tardez pas, envoyez votre code secret", "ASKS_FOR_SECRET"),
        ("Si vous ne communiquez pas votre code secret, tant pis", "ASKS_FOR_SECRET"),
        ("Votre code secret : tapez-le ici", "ASKS_FOR_SECRET"),
        ("Installez AnyDesk pour que je vous aide", "ASKS_TO_INSTALL_APP"),
        ("J'ai envoyé de l'argent par erreur sur votre numéro", "MONEY_BACK_TRICK"),
        ("Tapez votre code secret pour recevoir l'argent", "MONEY_BACK_TRICK"),
        ("Ici la gendarmerie, un mandat vous vise", "AUTHORITY_IMPERSONATION"),
    ],
)
def test_french_scam_signs_are_found(text, rule):
    assert rule in _codes(text)


@pytest.mark.parametrize(
    "text",
    [
        "Ne partagez jamais votre code secret",
        "N'envoyez jamais votre mot de passe",
        "Ne jamais communiquer votre code confidentiel",
        "Merci de ne pas partager votre code de vérification",
        "Nous ne vous demanderons jamais d'envoyer votre code secret",
        "Nous ne demandons jamais de communiquer votre mot de passe",
        "Votre code secret est personnel, ne le donnez à personne",
        "Surtout ne l'envoyez pas : ce code reçu est à vous",
        "Aucun agent ne doit vous demander : ne donnez pas votre code secret",
    ],
)
def test_french_warnings_are_not_flagged(text):
    assert "ASKS_FOR_SECRET" not in _codes(text)


@pytest.mark.parametrize(
    "text",
    [
        "Salut, on se voit demain pour déjeuner ?",
        "La réunion est reportée à jeudi, merci de confirmer ta présence.",
        "Votre colis sera livré entre 10 h et 12 h.",
        "Joyeux anniversaire ! J'apporte le gâteau ce soir.",
        "Le code promo du magasin est affiché à l'entrée.",
    ],
)
def test_ordinary_french_messages_stay_safe(text):
    assert calculate_score(analyze_message(text)).verdict == "safe"


def test_typical_french_scam_is_dangerous():
    text = (
        "URGENT : votre compte est bloqué. Envoyez immédiatement "
        "votre code secret."
    )
    assert calculate_score(analyze_message(text)).verdict == "dangerous"


# --- language choice ---


@pytest.mark.parametrize(
    "query, header, expected",
    [
        (None, None, "en"),
        (None, "fr-FR,fr;q=0.9,en;q=0.8", "fr"),
        (None, "en-GB,fr;q=0.5", "en"),
        (None, "de,mg;q=0.9", "en"),
        (None, "fr;q=abc", "en"),
        ("fr", "en", "fr"),
        ("en", "fr", "en"),
        ("xx", "fr", "fr"),
    ],
)
def test_pick_language(query, header, expected):
    assert pick_language(query, header) == expected


# --- translations are complete ---


def test_every_rule_code_has_a_french_explanation():
    source = "".join(
        path.read_text(encoding="utf-8")
        for path in (APP_DIR / "services").glob("*.py")
    )
    codes = set(re.findall(r'Finding\(\s*"([A-Z_]+)"', source))
    codes |= {combo.rule_code for combo in COMBOS}
    assert len(codes) > 30
    translated = {key.split(":")[0] for key in FINDINGS_FR}
    assert codes - translated == set()


def test_every_summary_note_and_message_has_french():
    from app.api import routes_auth, routes_keys, routes_reports, routes_scan
    from app.services import api_throttle

    sentences = set(SUMMARIES.values())
    for module in (routes_auth, routes_keys, routes_reports, routes_scan, api_throttle):
        for name, value in vars(module).items():
            if name.endswith(("_MSG", "_NOTE", "_SUMMARY")) and isinstance(value, str):
                sentences.add(value)
    assert sentences - set(TEXTS_FR) == set()


def test_explain_falls_back_to_english_without_values():
    assert explain("BRAND_IN_SUBDOMAIN", "English text", None, "fr") == "English text"
    assert "paytm" in explain("BRAND_IN_SUBDOMAIN", "x", {"brand": "paytm"}, "fr")


def test_campaign_titles_follow_the_language():
    title = "Phishing campaign targeting example.xyz"
    assert campaign_title(title, "phishing", "fr") == (
        "Campagne « Hameçonnage » visant example.xyz"
    )
    assert campaign_title(title, "phishing", "en") == title


# --- API output ---


def test_scan_is_answered_and_reread_in_either_language(test_db):
    app.dependency_overrides[get_age_lookup] = lambda: (lambda domain: 5)
    client = TestClient(app)
    posted = client.post(
        "/api/scan",
        json={"type": "url", "input": "http://paytm-refund.example.xyz/claim"},
        headers=FRENCH,
    ).json()
    french = {f["rule_code"]: f["explanation"] for f in posted["findings"]}
    assert "il y a seulement 5 jours" in french["DOMAIN_VERY_NEW"]
    assert "paytm" in french["BRAND_IN_SUBDOMAIN"]
    assert all(text.startswith(("Ce ", "Cet", "D'")) for text in french.values())
    assert posted["summary"].startswith(("Cela", "Des signes"))

    url = f"/api/scan/{posted['scan_id']}"
    assert client.get(url, headers=FRENCH).json() == posted
    english = client.get(url, headers={"Accept-Language": "en"}).json()
    assert english["summary"].startswith("This link")
    assert "5 days ago" in str(english["findings"])
    assert client.get(url + "?lang=fr").json() == posted

    # Stored text stays English; the values needed to translate are kept.
    db = test_db()
    try:
        rows = {r.rule_code: r for r in db.query(ScanFinding).all()}
    finally:
        db.close()
    assert rows["DOMAIN_VERY_NEW"].params == {"days": "5"}
    assert rows["DOMAIN_VERY_NEW"].explanation.startswith("This website")


def test_errors_notes_and_confirmations_are_translated(test_db):
    client = TestClient(app)
    missing = client.get("/api/scan/not-a-uuid", headers=FRENCH)
    assert missing.json() == {"detail": "Analyse introuvable"}
    unauthorised = client.get("/api/scans", headers=FRENCH)
    assert unauthorised.json() == {"detail": "Vous n'êtes pas connecté"}
    invalid = client.post(
        "/api/scan", json={"type": "message", "input": ""}, headers=FRENCH
    )
    assert invalid.status_code == 422
    assert invalid.json()["detail"][0]["msg"].startswith("Texte trop court")
    too_big = client.post(
        "/api/scan",
        json={"type": "message", "input": "a" * 30000},
        headers=FRENCH,
    )
    assert too_big.json() == {"detail": "Requête trop volumineuse"}
    scan = client.post(
        "/api/scan", json={"type": "upi", "input": "rahul@oksbi"}, headers=FRENCH
    )
    assert scan.json()["notes"][0].startswith("L'analyse")
    report = client.post(
        "/api/reports",
        json={"scam_type": "phishing", "content": "Un faux site demande un paiement."},
        headers=FRENCH,
    )
    assert report.json()["message"].startswith("Merci")
