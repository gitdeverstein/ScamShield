// The selected language, kept in localStorage. Plain functions (no React)
// so that lib/api.ts can read it when it builds a request.

import type { Language } from "./types";

export const LANGUAGE_STORAGE_KEY = "scamshield.lang";

// The language the running app shows when the visitor never chose one.
export const APP_DEFAULT_LANGUAGE: Language = "fr";

const listeners = new Set<() => void>();

// Used only when the browser refuses to write to storage (private mode…).
let unsaved: Language | null = null;

function isLanguage(value: unknown): value is Language {
  return value === "fr" || value === "en";
}

// The visitor's own choice, or null when none was made.
export function readStoredLanguage(): Language | null {
  if (unsaved !== null) {
    return unsaved;
  }
  try {
    const value = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isLanguage(value) ? value : null;
  } catch {
    return null;
  }
}

// Value of the Accept-Language header: the visitor's choice, otherwise the
// language of the page (<html lang>), otherwise English.
export function getRequestLanguage(): Language {
  const stored = readStoredLanguage();
  if (stored !== null) {
    return stored;
  }
  if (typeof document !== "undefined") {
    const pageLanguage = document.documentElement.lang;
    if (isLanguage(pageLanguage)) {
      return pageLanguage;
    }
  }
  return "en";
}

export function setLanguage(language: Language): void {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    unsaved = null;
  } catch {
    unsaved = language;
  }
  // Set right away so requests made during the re-render already match.
  document.documentElement.lang = language;
  listeners.forEach((listener) => listener());
}

// Also follows a change made in another tab.
export function subscribeLanguage(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}
