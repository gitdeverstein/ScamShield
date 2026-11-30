// Shape of every translation. Each language file is typed with this
// interface, so a missing (or misspelled) key fails the TypeScript build.

export type Language = "fr" | "en";

export type Verdict = "safe" | "suspicious" | "dangerous" | "unknown";

export type ScanKind = "url" | "message" | "upi" | "qr";

export type ScamType =
  | "phishing"
  | "upi_fraud"
  | "fake_kyc"
  | "lottery"
  | "digital_arrest"
  | "other";

// Rule codes produced by the backend analyzers and combination rules.
export type RuleCode =
  | "ACCOUNT_THREAT"
  | "ASKS_FOR_SECRET"
  | "ASKS_TO_INSTALL_APP"
  | "AT_SYMBOL_IN_URL"
  | "AUTHORITY_IMPERSONATION"
  | "BRAND_IN_SUBDOMAIN"
  | "BRAND_IN_UPI_NAME"
  | "DOMAIN_NEW"
  | "DOMAIN_VERY_NEW"
  | "INVALID_UPI_FORMAT"
  | "IP_ADDRESS_HOST"
  | "KNOWN_BAD_INDICATOR"
  | "LONG_URL"
  | "LOOKALIKE_DOMAIN"
  | "LOOKALIKE_UPI_HANDLE"
  | "MALFORMED_URL"
  | "MONEY_BACK_TRICK"
  | "NO_HTTPS"
  | "PUNYCODE_DOMAIN"
  | "QR_NOTE_SCAM_WORDS"
  | "QR_PAYEE_NAME_MISMATCH"
  | "QR_PREFILLED_AMOUNT"
  | "RANDOM_LOOKING_UPI"
  | "REDIRECT_CHAIN_LONG"
  | "REDIRECT_CROSS_DOMAIN"
  | "REWARD_BAIT"
  | "SCAM_KEYWORDS_IN_URL"
  | "SHORT_LINK"
  | "SUPPORT_WORD_IN_UPI"
  | "SUSPICIOUS_TLD"
  | "TOO_MANY_SUBDOMAINS"
  | "UNKNOWN_UPI_HANDLE"
  | "URGENCY_LANGUAGE"
  | "COMBO_BRAND_AND_SUSPICIOUS_TLD"
  | "COMBO_BRAND_AND_SCAM_KEYWORDS"
  | "COMBO_THREAT_AND_URGENCY"
  | "COMBO_SECRET_WITH_OTHER_SIGNS"
  | "COMBO_REWARD_WITH_LINK"
  | "COMBO_UPI_BRAND_WITH_BAD_HANDLE";

// Friendly error shown for a failed request, chosen by lib/api.ts.
export type ApiErrorCode =
  | "network"
  | "unauthorized"
  | "scanNotFound"
  | "invalidInput"
  | "rateLimited"
  | "server"
  | "generic"
  | "qrInvalidImage"
  | "qrTooLarge"
  | "qrNoCode"
  | "reportTarget"
  | "reportDuplicate"
  | "alreadyReviewed";

export type QrFileProblem = "type" | "empty" | "tooLarge";

type CheckTab = { label: string; fieldLabel: string; placeholder: string };

export interface Dictionary {
  meta: { title: string; description: string };
  common: {
    genericError: string;
    loading: string;
    loadMore: string;
    checkAnother: string;
    checking: string;
    cancel: string;
    close: string;
    logIn: string;
    register: string;
  };
  errors: Record<Exclude<ApiErrorCode, "rateLimited">, string> & {
    rateLimited: (seconds: number | null) => string;
  };
  language: { groupLabel: string };
  header: {
    navLabel: string;
    openMenu: string;
    closeMenu: string;
    menu: string;
    check: string;
    trending: string;
    report: string;
    history: string;
    apiKeys: string;
    admin: string;
    logout: string;
    login: string;
    useDark: string;
    useLight: string;
  };
  footer: { text: string };
  notFound: { title: string; text: string; home: string };
  home: {
    title: string;
    lede: string;
    tabsLabel: string;
    tabs: Record<ScanKind, CheckTab>;
    empty: string;
    tooLong: (max: number) => string;
    charactersLeft: (count: number) => string;
    submit: string;
    privacy: string;
  };
  qr: {
    dropLabel: string;
    dropText: string;
    formats: string;
    fileLabel: string;
    chosenFile: (name: string) => string;
    previewAlt: string;
    chooseFirst: string;
    submit: string;
    problems: Record<QrFileProblem, string>;
  };
  auth: {
    loginLede: string;
    noAccount: string;
    registerTitle: string;
    registerLede: string;
    haveAccount: string;
    email: string;
    emailPlaceholder: string;
    password: string;
    passwordPlaceholder: string;
    showPassword: string;
    hidePassword: string;
    show: string;
    hide: string;
    invalidEmail: string;
    passwordRule: (length: number) => string;
    invalidCredentials: string;
    goToLogin: string;
    pleaseWait: string;
  };
  verdicts: Record<Verdict, string>;
  unknownVerdict: string;
  verdictCard: {
    label: (title: string) => string;
    scoreText: (score: number) => string;
    scoreLabel: string;
    scoreValueText: (title: string, score: number) => string;
  };
  scanTypes: Record<ScanKind, string>;
  scamTypes: Record<ScamType, string>;
  targetTypes: { domain: string; upi: string; link: string };
  ruleCodes: Record<RuleCode, string>;
  findings: {
    none: string;
    notExamined: string;
    technical: string;
    technicalLine: (
      label: string | null,
      code: string,
      weight: number
    ) => string;
  };
  scan: {
    loadingTitle: string;
    loadingText: string;
    notFoundTitle: string;
    errorTitle: string;
    qrWarning: string;
    summaryLabel: string;
    summaryTitle: string;
    warningSigns: string;
    notes: string;
    linkPathLabel: string;
    linkPathTitle: string;
    safetyLine: string;
  };
  history: {
    title: string;
    loading: string;
    empty: string;
    checkSomething: string;
    score: (score: number) => string;
  };
  report: {
    title: string;
    lede: string;
    safetyTitle: string;
    safetyText: string;
    typeLabel: string;
    whatHappened: string;
    contentPlaceholder: string;
    targetLabel: string;
    optional: string;
    targetPlaceholder: string;
    tooShort: (min: number, now: number) => string;
    tooLong: (max: number) => string;
    targetTooLong: string;
    moreNeeded: (count: number, min: number, max: number) => string;
    charactersLeft: (count: number, max: number) => string;
    sending: string;
    submit: string;
  };
  trending: {
    title: string;
    lede: string;
    loading: string;
    weekTitle: string;
    searchTitle: string;
    searchLabel: string;
    searchPlaceholder: string;
    searchHint: string;
    searching: string;
    results: (count: number) => string;
    empty: string;
    type: (label: string) => string;
    reports: (count: number) => string;
    lastSeen: (date: string) => string;
    samplesLabel: string;
    noSample: string;
  };
  admin: {
    title: string;
    loading: string;
    lede: string;
    empty: string;
    loadingShort: string;
    notAllowedTitle: string;
    notAllowedText: string;
    typeLabel: string;
    targetLabel: (type: string) => string;
    approve: string;
    reject: string;
    confirmApprove: string;
    confirmReject: string;
    yesApprove: string;
    yesReject: string;
    working: string;
    loadError: string;
    loadMoreError: string;
    reviewError: string;
    alreadyReviewedRemoved: string;
  };
  keys: {
    title: string;
    loading: string;
    lede: string;
    loadError: string;
    createError: string;
    revokeError: string;
    usageError: string;
    nameRule: string;
    requestsPerDay: (count: number) => string;
    standardLimits: string;
    active: string;
    revoked: string;
    neverUsed: string;
    loadingUsage: string;
    todayRemaining: (remaining: number, limit: number | null) => string;
    usageBelow: string;
    usageChartLabel: string;
    usageDay: (date: string, count: number) => string;
    requests: (count: number) => string;
    noUsage: string;
    newKeyLabel: string;
    copyNowTitle: string;
    warningTitle: string;
    warningText: string;
    copy: string;
    copied: string;
    copiedHint: string;
    createSectionLabel: string;
    newKeyTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    nameCount: (length: number) => string;
    creating: string;
    create: string;
    listLabel: string;
    listTitle: (count: number) => string;
    empty: string;
    startsWith: string;
    lastUsed: (date: string) => string;
    seeUsage: string;
    revokeQuestion: string;
    revoking: string;
    yesRevoke: string;
    keepIt: string;
    revoke: string;
    howToLabel: string;
    howToTitle: string;
    replaceBefore: string;
    replaceAfter: string;
    exampleLabel: string;
  };
}
