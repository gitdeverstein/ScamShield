import type { Dictionary } from "./types";

// French typography:   (no-break space) before ":" and inside « »,
//   (narrow no-break space) before "?", "!" and ";".
// In French, 0 and 1 both take the singular.
const plural = (count: number, one: string, many: string) =>
  count < 2 ? one : many;

export const fr: Dictionary = {
  meta: {
    title: "Hamarino — Vérifiez avant de payer",
    description:
      "Collez un lien, un message ou un identifiant UPI et découvrez les signes d’alerte, expliqués simplement.",
  },
  common: {
    genericError: "Un problème est survenu. Veuillez réessayer.",
    loading: "Chargement…",
    loadMore: "Afficher plus",
    checkAnother: "Faire une autre vérification",
    checking: "Vérification…",
    cancel: "Annuler",
    close: "Fermer",
    logIn: "Se connecter",
    register: "S’inscrire",
  },
  errors: {
    network:
      "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.",
    unauthorized: "Veuillez d’abord vous connecter, puis réessayer.",
    scanNotFound:
      "Analyse introuvable. Elle a peut-être été supprimée, ou le lien est incorrect.",
    invalidInput: "Vérifiez ce que vous avez saisi et réessayez.",
    rateLimited: (seconds) =>
      seconds === null
        ? "Trop de vérifications. Patientez un instant, puis réessayez."
        : `Trop de vérifications. Patientez ${seconds} ${plural(seconds, "seconde", "secondes")}, puis réessayez.`,
    server:
      "Un problème est survenu de notre côté. Veuillez réessayer plus tard.",
    generic: "Un problème est survenu. Veuillez réessayer.",
    qrInvalidImage:
      "Ce fichier n’est pas une image valide. Choisissez une photo de code QR au format PNG, JPEG ou WEBP.",
    qrTooLarge:
      "L’image est trop lourde (5 Mo maximum). Choisissez un fichier plus petit.",
    qrNoCode:
      "Aucun code QR trouvé dans cette image. Essayez avec une photo plus nette.",
    reportTarget:
      "Cette cible ne peut pas être signalée. Vérifiez le lien, le domaine ou l’identifiant UPI et réessayez.",
    reportDuplicate:
      "Vous avez déjà signalé cette cible récemment. Merci, nous allons examiner votre premier signalement.",
    alreadyReviewed:
      "Ce signalement a déjà été examiné par une autre personne.",
  },
  language: { groupLabel: "Langue" },
  header: {
    navLabel: "Navigation principale",
    openMenu: "Ouvrir le menu",
    closeMenu: "Fermer le menu",
    menu: "Menu",
    check: "Vérifier",
    trending: "Tendances",
    report: "Signaler",
    history: "Historique",
    apiKeys: "Clés API",
    admin: "Administration",
    logout: "Se déconnecter",
    login: "Connexion",
    useDark: "Passer en mode sombre",
    useLight: "Passer en mode clair",
  },
  footer: {
    text: "Hamarino repère uniquement des signes d’alerte. Il ne peut pas prouver qu’une chose est sûre. Ne communiquez jamais vos codes à usage unique (OTP) ni vos codes PIN.",
  },
  notFound: {
    title: "Page introuvable",
    text: "Cette page n’existe pas, ou le lien est incorrect.",
    home: "Aller à la vérification",
  },
  home: {
    title: "Vérifiez un lien, un message, un identifiant UPI ou une image QR",
    lede: "Collez ce qui vous paraît suspect : nous vous montrons les signes d’alerte avec des mots simples.",
    tabsLabel: "Que voulez-vous vérifier ?",
    tabs: {
      url: {
        label: "Lien",
        fieldLabel: "Lien à vérifier",
        placeholder: "ex. : https://example.com/une-offre",
      },
      message: {
        label: "Message",
        fieldLabel: "Message à vérifier",
        placeholder:
          "ex. : Votre compte sera bloqué aujourd’hui, mettez à jour votre KYC maintenant",
      },
      upi: {
        label: "Identifiant UPI",
        fieldLabel: "Identifiant UPI à vérifier",
        placeholder: "ex. : shop@okaxis",
      },
      qr: {
        label: "Image QR",
        fieldLabel: "Image QR à vérifier",
        placeholder: "",
      },
    },
    empty: "Saisissez ou collez d’abord quelque chose à vérifier.",
    tooLong: (max) =>
      `Ce texte est trop long. Limitez-vous à ${max} caractères.`,
    charactersLeft: (count) =>
      `${count} ${plural(count, "caractère restant", "caractères restants")}`,
    submit: "Vérifier",
    privacy:
      "Vos liens ne s’ouvrent pas dans votre navigateur. Ne communiquez jamais vos codes à usage unique (OTP) ni vos codes PIN.",
  },
  qr: {
    dropLabel:
      "Choisir une image QR. Vous pouvez aussi glisser-déposer un fichier ici.",
    dropText: "Déposez ici une photo de code QR, ou choisissez un fichier.",
    formats: "PNG, JPEG ou WEBP, 5 Mo maximum.",
    fileLabel: "Fichier image du code QR",
    chosenFile: (name) => `Fichier choisi : ${name}`,
    previewAlt: "Aperçu de l’image QR choisie",
    chooseFirst: "Choisissez d’abord une image.",
    submit: "Vérifier l’image QR",
    problems: {
      type: "Choisissez une image PNG, JPEG ou WEBP.",
      empty: "Ce fichier semble vide. Choisissez une autre image.",
      tooLarge:
        "L’image est trop lourde (5 Mo maximum). Choisissez un fichier plus petit.",
    },
  },
  auth: {
    loginLede: "Content de vous revoir. Votre historique vous attend.",
    noAccount: "Pas encore de compte ?",
    registerTitle: "Créez votre compte",
    registerLede:
      "Un compte rassemble votre historique d’analyses au même endroit. C’est gratuit.",
    haveAccount: "Vous avez déjà un compte ?",
    email: "Adresse e-mail",
    emailPlaceholder: "ex. : vous@example.com",
    password: "Mot de passe",
    passwordPlaceholder: "Votre mot de passe",
    showPassword: "Afficher le mot de passe",
    hidePassword: "Masquer le mot de passe",
    show: "Afficher",
    hide: "Masquer",
    invalidEmail: "Saisissez une adresse e-mail valide.",
    passwordRule: (length) =>
      `Le mot de passe doit contenir de 10 à 128 caractères (actuellement ${length}).`,
    invalidCredentials: "Adresse e-mail ou mot de passe incorrect",
    goToLogin: "Aller à la connexion",
    pleaseWait: "Veuillez patienter…",
  },
  verdicts: {
    safe: "Rien d’inquiétant pour l’instant",
    suspicious: "Soyez prudent",
    dangerous: "Probablement une arnaque",
    unknown: "Impossible de vérifier ce lien",
  },
  unknownVerdict: "Résultat inconnu",
  verdictCard: {
    label: (title) => `Verdict : ${title}`,
    scoreText: (score) => `Score de risque : ${score} sur 100`,
    scoreLabel: "Score de risque",
    scoreValueText: (title, score) =>
      `${title}. Score de risque : ${score} sur 100.`,
  },
  scanTypes: {
    url: "Lien",
    message: "Message",
    upi: "Identifiant UPI",
    qr: "Image QR",
  },
  scamTypes: {
    phishing: "Faux lien ou faux site (hameçonnage)",
    upi_fraud: "Fraude UPI ou au paiement",
    fake_kyc: "Faux contrôle d’identité (KYC) ou faux appel de la banque",
    lottery: "Arnaque à la loterie ou au cadeau",
    digital_arrest: "Fausse arrestation en ligne ou menace policière",
    other: "Autre chose",
  },
  targetTypes: { domain: "site web", upi: "identifiant UPI", link: "lien" },
  ruleCodes: {
    ACCOUNT_THREAT: "Menace de blocage du compte",
    ASKS_FOR_SECRET: "Demande d’un code secret ou d’un mot de passe",
    ASKS_TO_INSTALL_APP: "Demande d’installer une application",
    AT_SYMBOL_IN_URL: "Signe @ dans le lien",
    AUTHORITY_IMPERSONATION: "Se fait passer pour une autorité",
    BRAND_IN_SUBDOMAIN: "Nom de marque sur un site non officiel",
    BRAND_IN_UPI_NAME: "Nom de marque dans l’identifiant UPI",
    DOMAIN_NEW: "Site récent",
    DOMAIN_VERY_NEW: "Site très récent",
    INVALID_UPI_FORMAT: "Format d’identifiant UPI non valide",
    IP_ADDRESS_HOST: "Adresse en chiffres au lieu d’un nom",
    KNOWN_BAD_INDICATOR: "Déjà signalé",
    LONG_URL: "Lien très long",
    LOOKALIKE_DOMAIN: "Nom de site imitant un autre",
    LOOKALIKE_UPI_HANDLE: "Suffixe UPI imitant un autre",
    MALFORMED_URL: "Lien mal formé",
    MONEY_BACK_TRICK: "Piège au remboursement",
    NO_HTTPS: "Connexion non sécurisée (sans https)",
    PUNYCODE_DOMAIN: "Caractères étrangers trompeurs",
    QR_NOTE_SCAM_WORDS: "Mots suspects dans la note du code QR",
    QR_PAYEE_NAME_MISMATCH: "Nom du bénéficiaire incohérent",
    QR_PREFILLED_AMOUNT: "Montant déjà rempli",
    RANDOM_LOOKING_UPI: "Nom UPI qui semble aléatoire",
    REDIRECT_CHAIN_LONG: "Trop de redirections",
    REDIRECT_CROSS_DOMAIN: "Arrivée sur un autre site",
    REWARD_BAIT: "Promesse de cadeau ou de gain",
    SCAM_KEYWORDS_IN_URL: "Mots suspects dans le lien",
    SHORT_LINK: "Lien raccourci",
    SUPPORT_WORD_IN_UPI:
      "Mot lié à l’assistance ou au remboursement dans l’identifiant UPI",
    SUSPICIOUS_TLD: "Terminaison de site risquée",
    TOO_MANY_SUBDOMAINS: "Adresse découpée en trop de parties",
    UNKNOWN_UPI_HANDLE: "Suffixe UPI peu courant",
    URGENCY_LANGUAGE: "Pression pour agir vite",
    COMBO_BRAND_AND_SUSPICIOUS_TLD:
      "Nom de marque et terminaison de site risquée",
    COMBO_BRAND_AND_SCAM_KEYWORDS: "Nom de marque et mots suspects",
    COMBO_THREAT_AND_URGENCY: "Menace et pression combinées",
    COMBO_SECRET_WITH_OTHER_SIGNS:
      "Demande de secret avec d’autres signes d’alerte",
    COMBO_REWARD_WITH_LINK: "Promesse de gain avec un lien risqué",
    COMBO_UPI_BRAND_WITH_BAD_HANDLE: "Signes d’alerte UPI combinés",
  },
  findings: {
    none: "Aucun signe d’alerte important trouvé.",
    notExamined: "La page n’a pas pu être examinée.",
    technical: "Détails techniques",
    technicalLine: (label, code, weight) =>
      label === null
        ? `${code} (poids ${weight})`
        : `${label} : ${code} (poids ${weight})`,
  },
  scan: {
    loadingTitle: "Analyse en cours…",
    loadingText: "Chargement du résultat, veuillez patienter.",
    notFoundTitle: "Analyse introuvable",
    errorTitle: "Impossible de charger l’analyse",
    qrWarning:
      "Un code QR sert uniquement à PAYER. Si quelqu’un vous demande de scanner un code QR pour RECEVOIR de l’argent, c’est une arnaque.",
    summaryLabel: "Que faire",
    summaryTitle: "Que faire",
    warningSigns: "Signes d’alerte",
    notes: "Remarques",
    linkPathLabel: "Parcours du lien",
    linkPathTitle: "Où mène ce lien",
    safetyLine:
      "Une analyse recherche seulement des signes de risque. Elle ne peut pas prouver qu’une chose est sûre.",
  },
  history: {
    title: "Votre historique d’analyses",
    loading: "Chargement de vos analyses, veuillez patienter.",
    empty: "Vous n’avez pas encore d’analyse.",
    checkSomething: "Faire une vérification",
    score: (score) => `Score : ${score} sur 100`,
  },
  report: {
    title: "Signaler une arnaque",
    lede: "Prévenez les autres. Notre équipe vérifie votre signalement avant de le publier.",
    safetyTitle: "Protégez-vous :",
    safetyText:
      "n’indiquez jamais de mot de passe, de code à usage unique (OTP), de numéro de carte ni votre propre numéro de téléphone.",
    typeLabel: "Type d’arnaque",
    whatHappened: "Que s’est-il passé ?",
    contentPlaceholder:
      "ex. : On m’a appelé pour me dire que mon compte serait bloqué si je ne donnais pas un code OTP…",
    targetLabel: "Lien, domaine ou identifiant UPI suspect",
    optional: "(facultatif)",
    targetPlaceholder: "ex. : evil-offer.example ou shop@okaxis",
    tooShort: (min, now) =>
      `Décrivez ce qui s’est passé en au moins ${min} caractères (actuellement ${now}).`,
    tooLong: (max) =>
      `Cette description est trop longue. Limitez-vous à ${max} caractères.`,
    targetTooLong:
      "Ce lien ou cet identifiant est trop long (500 caractères maximum).",
    moreNeeded: (count, min, max) =>
      `Encore ${count} ${plural(count, "caractère nécessaire", "caractères nécessaires")} (minimum ${min}, maximum ${max})`,
    charactersLeft: (count, max) =>
      `${count} ${plural(count, "caractère restant", "caractères restants")} (maximum ${max})`,
    sending: "Envoi…",
    submit: "Envoyer le signalement",
  },
  trending: {
    title: "Arnaques du moment",
    lede: "Les signalements viennent des utilisateurs et sont vérifiés, mais des erreurs restent possibles.",
    loading: "Chargement des arnaques du moment, veuillez patienter.",
    weekTitle: "Les plus signalées cette semaine",
    searchTitle: "Rechercher une arnaque",
    searchLabel: "Rechercher par nom ou par lien",
    searchPlaceholder: "Saisissez au moins 3 lettres, ex. : kyc",
    searchHint: "Saisissez au moins 3 caractères pour lancer la recherche.",
    searching: "Recherche en cours, veuillez patienter.",
    results: (count) =>
      `${count} ${plural(count, "résultat trouvé", "résultats trouvés")}.`,
    empty:
      "Aucune arnaque à afficher pour le moment. Revenez un peu plus tard.",
    type: (label) => `Type : ${label}`,
    reports: (count) =>
      `${count} ${plural(count, "signalement", "signalements")}`,
    lastSeen: (date) => `Vue pour la dernière fois le ${date}`,
    samplesLabel: "Exemples de cibles",
    noSample: "Aucun exemple de lien partagé pour l’instant.",
  },
  admin: {
    title: "Examiner les signalements",
    loading: "Chargement des signalements en attente, veuillez patienter.",
    lede: "Approuvez les vraies arnaques pour que les autres les voient. Rejetez les erreurs et le spam.",
    empty: "Aucun signalement en attente. Bravo, tout a été examiné.",
    loadingShort: "Chargement, veuillez patienter.",
    notAllowedTitle: "Accès refusé",
    notAllowedText:
      "Vous n’avez pas l’autorisation d’afficher cette page (403). Si vous êtes administrateur, connectez-vous avec votre compte administrateur.",
    typeLabel: "Type :",
    targetLabel: (type) => `Cible (${type}) :`,
    approve: "Approuver",
    reject: "Rejeter",
    confirmApprove: "Approuver ce signalement ?",
    confirmReject: "Rejeter ce signalement ?",
    yesApprove: "Oui, approuver",
    yesReject: "Oui, rejeter",
    working: "Traitement…",
    loadError: "Impossible de charger les signalements. Veuillez réessayer.",
    loadMoreError:
      "Impossible de charger d’autres signalements. Veuillez réessayer.",
    reviewError: "Impossible de terminer cet examen. Veuillez réessayer.",
    alreadyReviewedRemoved:
      "Ce signalement a déjà été examiné par une autre personne. Il a été retiré de votre liste.",
  },
  keys: {
    title: "Vos clés API",
    loading: "Chargement de vos clés API, veuillez patienter.",
    lede: "Les clés permettent à vos propres applications de vérifier des liens avec Hamarino. Gardez-les secrètes, comme des mots de passe.",
    loadError: "Impossible de charger vos clés API. Veuillez réessayer.",
    createError: "Impossible de créer la clé. Veuillez réessayer.",
    revokeError: "Impossible de révoquer la clé. Veuillez réessayer.",
    usageError: "Impossible de charger l’utilisation. Veuillez réessayer.",
    nameRule: "Donnez à la clé un nom de 1 à 50 caractères.",
    requestsPerDay: (count) =>
      `${count} ${plural(count, "requête", "requêtes")} par jour`,
    standardLimits: "Limites standard",
    active: "Active",
    revoked: "Révoquée",
    neverUsed: "Jamais utilisée",
    loadingUsage: "Chargement de l’utilisation, veuillez patienter.",
    todayRemaining: (remaining, limit) =>
      `Aujourd’hui, il vous reste ${remaining} ${plural(remaining, "requête", "requêtes")}${limit !== null ? ` sur ${limit}` : ""}.`,
    usageBelow: "L’utilisation des 14 derniers jours est affichée ci-dessous.",
    usageChartLabel: "Requêtes par jour sur 14 jours",
    usageDay: (date, count) =>
      `${date} : ${count} ${plural(count, "requête", "requêtes")}`,
    requests: (count) => `${count} ${plural(count, "requête", "requêtes")}`,
    noUsage: "Aucune utilisation au cours des 14 derniers jours.",
    newKeyLabel: "Nouvelle clé API",
    copyNowTitle: "Copiez votre nouvelle clé maintenant",
    warningTitle: "Attention :",
    warningText:
      "c’est la seule fois que vous verrez cette clé. Copiez-la maintenant.",
    copy: "Copier",
    copied: "Copiée ✓",
    copiedHint: "Clé copiée. Conservez-la en lieu sûr.",
    createSectionLabel: "Créer une nouvelle clé API",
    newKeyTitle: "Nouvelle clé",
    nameLabel: "Nom de la clé",
    namePlaceholder: "ex. : Mon site web",
    nameCount: (length) => `${length}/50 caractères.`,
    creating: "Création…",
    create: "Créer la clé",
    listLabel: "Vos clés",
    listTitle: (count) => `Vos clés (${count})`,
    empty:
      "Vous n’avez pas encore de clé API. Créez-en une ci-dessus pour commencer.",
    startsWith: "Commence par",
    lastUsed: (date) => `Dernière utilisation : ${date}`,
    seeUsage: "Voir l’utilisation (14 derniers jours)",
    revokeQuestion:
      "Révoquer cette clé ? Elle cessera de fonctionner immédiatement.",
    revoking: "Révocation…",
    yesRevoke: "Oui, révoquer",
    keepIt: "La conserver",
    revoke: "Révoquer",
    howToLabel: "Comment utiliser votre clé",
    howToTitle: "Comment appeler l’API",
    replaceBefore: "Remplacez",
    replaceAfter:
      "par votre propre clé. Cet exemple utilise un texte de remplacement, pas une vraie clé.",
    exampleLabel: "Exemple de commande curl",
  },
};
