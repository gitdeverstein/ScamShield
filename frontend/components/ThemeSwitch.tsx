"use client";

import { useSyncExternalStore } from "react";
import { useI18n } from "@/lib/i18n";

export type Theme = "light" | "dark";

// Same key as public/theme.js.
export const THEME_KEY = "hamarino.theme";

const DARK_QUERY = "(prefers-color-scheme: dark)";
const listeners = new Set<() => void>();

function currentTheme(): Theme {
  const chosen = document.documentElement.dataset.theme;
  if (chosen === "light" || chosen === "dark") return chosen;
  return window.matchMedia?.(DARK_QUERY).matches ? "dark" : "light";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const device = window.matchMedia?.(DARK_QUERY);
  device?.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    device?.removeEventListener("change", listener);
  };
}

function chooseTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage can be blocked: the choice then lasts until the page reloads.
  }
  listeners.forEach((listener) => listener());
}

// One button showing the mode it leads to: a moon in light, a sun in dark.
export default function ThemeSwitch() {
  const { t } = useI18n();
  const theme = useSyncExternalStore<Theme>(
    subscribe,
    currentTheme,
    () => "light"
  );
  const next: Theme = theme === "dark" ? "light" : "dark";
  const label = next === "dark" ? t.header.useDark : t.header.useLight;
  return (
    <button
      type="button"
      className="theme-switch"
      aria-label={label}
      title={label}
      onClick={() => chooseTheme(next)}
    >
      <svg
        viewBox="0 0 24 24"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        data-icon={next === "dark" ? "moon" : "sun"}
      >
        {next === "dark" ? (
          <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" />
        ) : (
          <>
            <circle cx="12" cy="12" r="4.25" />
            <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" />
          </>
        )}
      </svg>
    </button>
  );
}
