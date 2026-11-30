"use client";

import { useI18n, type Language } from "@/lib/i18n";

// Each language is named in its own language.
const CHOICES: { code: Language; short: string; name: string }[] = [
  { code: "fr", short: "Fr", name: "Français" },
  { code: "en", short: "En", name: "English" },
];

// Two real buttons: reachable with Tab, activated with Enter or Space.
export default function LanguageSwitch() {
  const { lang, t, setLanguage } = useI18n();
  return (
    <div
      className="lang-switch"
      role="group"
      aria-label={t.language.groupLabel}
    >
      {CHOICES.map((c) => (
        <button
          key={c.code}
          type="button"
          className="lang-option"
          lang={c.code}
          aria-label={c.name}
          aria-pressed={lang === c.code}
          onClick={() => setLanguage(c.code)}
        >
          {c.short}
        </button>
      ))}
    </div>
  );
}
