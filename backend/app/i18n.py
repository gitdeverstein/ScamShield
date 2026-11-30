"""French and English for everything the API says to people.

Text is produced and stored in English; it is translated when a response is
built, so one stored scan can be read in either language. Rule codes,
verdicts and statuses are identifiers and are never translated.
"""

from __future__ import annotations

from collections.abc import Mapping

DEFAULT_LANGUAGE = "en"
LANGUAGES = ("en", "fr")


def pick_language(query_value: str | None, accept_language: str | None) -> str:
    """"?lang=" wins, then the best Accept-Language match, then English."""
    wanted = (query_value or "").strip().lower()
    if wanted in LANGUAGES:
        return wanted
    best, best_weight = DEFAULT_LANGUAGE, 0.0
    # Only the first few entries matter; a huge header is not worth parsing.
    for item in (accept_language or "")[:200].split(",")[:10]:
        tag, _, parameters = item.strip().partition(";")
        primary = tag.strip().lower().split("-", 1)[0]
        if primary not in LANGUAGES:
            continue
        weight = 1.0
        name, _, value = parameters.strip().partition("=")
        if name.strip() == "q":
            try:
                weight = float(value)
            except ValueError:
                weight = 0.0
        if weight > best_weight:
            best, best_weight = primary, weight
    return best


def request_language(request) -> str:
    """Language for one Starlette/FastAPI request."""
    return pick_language(
        request.query_params.get("lang"), request.headers.get("accept-language")
    )


# Finding explanations, by rule code. "{name}" values come from the finding.
FINDINGS_FR: dict[str, str] = {
    # Links
    "NO_HTTPS": "Ce lien utilise http au lieu de https : les données ne sont pas chiffrées.",
    "IP_ADDRESS_HOST": "Ce lien utilise une adresse IP au lieu d'un nom de site normal, ce qui est suspect.",
    "SUSPICIOUS_TLD": "Ce lien se termine par {tld}, une terminaison souvent utilisée par les escrocs. Soyez prudent.",
    "AT_SYMBOL_IN_URL": "Ce lien contient un signe @ qui cache la véritable adresse du site.",
    "TOO_MANY_SUBDOMAINS": "Ce lien comporte trop d'éléments avant le nom de domaine principal, une façon de vous tromper.",
    "LONG_URL": "Ce lien est très long, ce qui sert souvent à cacher la véritable adresse.",
    "PUNYCODE_DOMAIN": "Ce lien utilise des caractères étrangers spéciaux qui peuvent imiter le nom d'un vrai site.",
    "BRAND_IN_SUBDOMAIN": "Ce lien mentionne {brand} mais ne mène pas au site officiel de {brand}.",
    "LOOKALIKE_DOMAIN": "Ce nom de site ressemble beaucoup au vrai site de {brand}, avec une ou deux lettres changées.",
    "SCAM_KEYWORDS_IN_URL": "Ce lien contient le mot « {keyword} », utilisé par les escrocs pour faire peur ou donner envie.",
    "DOMAIN_VERY_NEW": "Ce site a été créé il y a seulement {days} jours. Les sites d'arnaque sont souvent tout neufs.",
    "DOMAIN_NEW": "Ce site a été créé il y a {days} jours, ce qui est assez récent. Soyez prudent.",
    "REDIRECT_CHAIN_LONG": "Ce lien enchaîne trop de redirections avant d'atteindre la page finale.",
    "REDIRECT_CROSS_DOMAIN": "Ce lien finit par ouvrir un autre site que celui de départ.",
    "MALFORMED_URL": "Ce lien est mal formé, ce qui peut servir à échapper aux contrôles. Ne l'ouvrez pas.",
    "KNOWN_BAD_INDICATOR:domain": "D'autres utilisateurs ont signalé ce site comme dangereux. Soyez prudent, mais cela seul ne prouve pas une arnaque.",
    "KNOWN_BAD_INDICATOR:upi": "Cet identifiant UPI a déjà été signalé comme dangereux : ne payez pas.",
    # Messages
    "URGENCY_LANGUAGE": "Ce message vous presse d'agir vite, une technique pour vous empêcher de réfléchir.",
    "ACCOUNT_THREAT": "Ce message menace de bloquer votre compte, une technique pour vous faire peur.",
    "REWARD_BAIT": "Ce message promet un prix ou une récompense pour vous appâter.",
    "ASKS_FOR_SECRET": "Ce message vous demande un code secret, un code reçu par SMS, un cryptogramme ou un mot de passe. Une vraie banque ne les demande jamais.",  # nosec B105 - user-facing sentence
    "ASKS_TO_INSTALL_APP": "Ce message vous demande d'installer une application ou un fichier qui peut donner aux escrocs le contrôle de votre téléphone.",
    "MONEY_BACK_TRICK": "Ce message cherche à vous faire renvoyer de l'argent ou saisir votre code secret. Aucun code n'est nécessaire pour recevoir de l'argent.",
    "AUTHORITY_IMPERSONATION": "Ce message se fait passer pour la police ou une autre autorité pour vous effrayer.",
    "SHORT_LINK": "Ce message utilise un lien raccourci qui cache la véritable adresse du site.",
    # UPI and QR
    "INVALID_UPI_FORMAT": "Cet identifiant UPI n'a pas la forme d'une adresse UPI valide avec un seul signe @.",
    "UNKNOWN_UPI_HANDLE": "Le suffixe de cet identifiant UPI ne fait pas partie des suffixes courants. Soyez prudent.",
    "LOOKALIKE_UPI_HANDLE": "Le suffixe de cet identifiant UPI ressemble beaucoup à un suffixe connu, avec une lettre changée.",
    "BRAND_IN_UPI_NAME": "Ce nom UPI utilise la marque « {brand} » mais le suffixe n'est pas le suffixe officiel de {brand}.",
    "SUPPORT_WORD_IN_UPI": "Ce nom UPI contient un mot lié à l'assistance ou au remboursement, souvent utilisé par les escrocs.",
    "RANDOM_LOOKING_UPI": "Ce nom UPI mélange des lettres et de nombreux chiffres qui semblent pris au hasard.",
    "QR_PAYEE_NAME_MISMATCH": "Ce code QR indique le bénéficiaire « {payee} », mais l'identifiant UPI n'appartient pas à {brand}.",
    "QR_PREFILLED_AMOUNT": "Un montant est déjà rempli dans ce code QR. Vérifiez-le avant de payer.",
    "QR_NOTE_SCAM_WORDS": "La note de ce code QR contient un mot que les escrocs utilisent souvent pour tromper.",
    # Combinations
    "COMBO_BRAND_AND_SUSPICIOUS_TLD": "Ce lien imite une marque connue et utilise une terminaison risquée : ensemble, c'est bien plus dangereux.",
    "COMBO_BRAND_AND_SCAM_KEYWORDS": "Ce lien imite une marque connue et utilise aussi des mots comme KYC ou remboursement, une association fréquente chez les escrocs.",
    "COMBO_THREAT_AND_URGENCY": "Ce message menace votre compte et vous presse en même temps : un piège classique.",
    "COMBO_SECRET_WITH_OTHER_SIGNS": "Ce message demande un code ou un mot de passe en plus d'autres signes d'alerte, ce qui le rend plus dangereux.",  # nosec B105 - user-facing sentence
    "COMBO_REWARD_WITH_LINK": "Ce message promet un prix et contient un lien : c'est le fonctionnement habituel des fausses loteries.",
    "COMBO_UPI_BRAND_WITH_BAD_HANDLE": "Cet identifiant UPI associe une marque ou un mot d'assistance à un suffixe étrange, ce qui ressemble à une usurpation.",
}

# Fixed sentences: summaries, notes, errors and confirmations.
TEXTS_FR: dict[str, str] = {
    # Summaries
    "No strong scam signs found, but stay careful with payments.": "Aucun signe fort d'arnaque trouvé, mais restez prudent avec les paiements.",
    "This link shows some warning signs. Do not pay or share OTPs before verifying.": "Des signes d'alerte sont présents. Ne payez pas et ne partagez aucun code avant d'avoir vérifié.",
    "This link looks dangerous. Do not pay, click further, or share personal details.": "Cela semble dangereux. Ne payez pas, ne cliquez pas et ne partagez aucune information personnelle.",
    "We could not open this link, so we cannot tell whether it is safe. Do not pay or share OTPs unless you have verified it yourself.": "Nous n'avons pas pu ouvrir ce lien : impossible de dire s'il est sûr. Ne payez pas et ne partagez aucun code sans avoir vérifié vous-même.",
    # Notes
    "We could not safely open this link, so only the address itself was checked.": "Ce lien n'a pas pu être ouvert sans risque : seule son adresse a été analysée.",
    "Links in the message were checked by address only.": "Les liens du message ont été analysés d'après leur adresse uniquement.",
    "A scan only checks signs of risk. It cannot prove that a UPI ID is safe.": "L'analyse ne cherche que des signes de risque. Elle ne peut pas prouver qu'un identifiant UPI est sûr.",
    "A QR code is only for PAYING. If someone asks you to scan a QR code to RECEIVE money, it is a scam.": "Un code QR sert uniquement à PAYER. Si quelqu'un vous demande d'en scanner un pour RECEVOIR de l'argent, c'est une arnaque.",
    "This result could not be saved.": "Ce résultat n'a pas pu être enregistré.",
    "We could not check how old this website is.": "Nous n'avons pas pu vérifier l'âge de ce site.",
    # Scanning
    "This file is not a valid image": "Ce fichier n'est pas une image valide",
    "The image is too large (max 5 MB)": "L'image est trop lourde (5 Mo maximum)",
    "No QR code found in this image": "Aucun code QR trouvé dans cette image",
    "Scan not found": "Analyse introuvable",
    # Accounts
    "Not authenticated": "Vous n'êtes pas connecté",
    "Admin access required": "Accès réservé aux administrateurs",
    "If this email can be registered, your account is created": "Si cette adresse peut être inscrite, votre compte est créé",
    "Invalid email or password": "Adresse e-mail ou mot de passe incorrect",
    "Too many failed login attempts. Try again later.": "Trop de tentatives de connexion échouées. Réessayez plus tard.",
    "Logged out": "Vous êtes déconnecté",
    # API keys and limits
    "You already have 5 active keys. Revoke one first.": "Vous avez déjà 5 clés actives. Révoquez-en une d'abord.",
    "API key not found": "Clé API introuvable",
    "Name must be 1 to 50 characters.": "Le nom doit comporter de 1 à 50 caractères.",
    "API key revoked": "Clé API révoquée",
    "Rate limit exceeded": "Limite de requêtes dépassée",
    "Invalid API key": "Clé API non valide",
    # Reports
    "Thanks! Your report will be reviewed before it appears publicly.": "Merci ! Votre signalement sera examiné avant d'apparaître publiquement.",
    "This target cannot be reported": "Cette cible ne peut pas être signalée",
    "You have already reported this target recently.": "Vous avez déjà signalé cette cible récemment.",
    "Too many reports. Try again later.": "Trop de signalements. Réessayez plus tard.",
    "This report has already been reviewed.": "Ce signalement a déjà été examiné.",
    "Unknown report status.": "Statut de signalement inconnu.",
    "Report not found": "Signalement introuvable",
    "Tell us the suspicious link, domain or UPI ID.": "Indiquez le lien, le domaine ou l'identifiant UPI suspect.",
    "That target is too long to report.": "Cette cible est trop longue pour être signalée.",
    "That UPI ID does not look valid. Check it and try again.": "Cet identifiant UPI ne semble pas valide. Vérifiez-le et réessayez.",
    "That link does not look valid. Check it and try again.": "Ce lien ne semble pas valide. Vérifiez-le et réessayez.",
    # Generic
    "Request body too large": "Requête trop volumineuse",
    "Something went wrong": "Une erreur est survenue",
    "Not Found": "Introuvable",
    "Method Not Allowed": "Méthode non autorisée",
}

SCAM_TYPES_FR = {
    "phishing": "Hameçonnage",
    "upi_fraud": "Fraude UPI",
    "fake_kyc": "Faux KYC",
    "lottery": "Fausse loterie",
    "digital_arrest": "Fausse arrestation",
    "other": "Arnaque",
}


def translate(text: str, lang: str) -> str:
    """A fixed sentence in the wanted language, unchanged when unknown."""
    if lang != "fr":
        return text
    return TEXTS_FR.get(text, text)


def explain(
    rule_code: str, explanation: str, params: Mapping[str, str] | None, lang: str
) -> str:
    """A finding explanation in the wanted language.

    Falls back to the English text when a translation or a value is missing,
    for example for scans saved before values were stored.
    """
    if lang != "fr":
        return explanation
    values = dict(params or {})
    key = rule_code
    variant = values.get("variant")
    if variant:
        key = f"{rule_code}:{variant}"
    template = FINDINGS_FR.get(key)
    if template is None:
        return explanation
    try:
        return template.format(**values)
    except (KeyError, IndexError, ValueError):
        return explanation


def campaign_title(title: str, scam_type: str, lang: str) -> str:
    """Translate a generated campaign title, keeping its (masked) target."""
    if lang != "fr":
        return title
    label = SCAM_TYPES_FR.get(scam_type, "Arnaque")
    _, separator, target = title.partition(" campaign targeting ")
    if separator:
        return f"Campagne « {label} » visant {target}"
    return f"Campagne « {label} »"


# Request validation errors, by Pydantic error type.
_VALIDATION_FR = {
    "missing": "Ce champ est obligatoire.",
    "string_too_short": "Texte trop court (minimum {min_length} caractères).",
    "string_too_long": "Texte trop long (maximum {max_length} caractères).",
    "literal_error": "Valeur non autorisée.",
    "greater_than_equal": "La valeur doit être au moins égale à {ge}.",
    "less_than_equal": "La valeur doit être au plus égale à {le}.",
}


def validation_message(error: Mapping, lang: str) -> str:
    message = str(error.get("msg", ""))
    if lang != "fr":
        return message
    if "Enter a valid email address." in message:
        return "Saisissez une adresse e-mail valide."
    template = _VALIDATION_FR.get(str(error.get("type", "")))
    if template is None:
        return "Valeur non valide."
    try:
        return template.format(**(error.get("ctx") or {}))
    except (KeyError, IndexError, ValueError):
        return "Valeur non valide."
