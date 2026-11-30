"use client";

import {
  createContext,
  useContext,
  useLayoutEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { en } from "./en";
import { fr } from "./fr";
import {
  APP_DEFAULT_LANGUAGE,
  readStoredLanguage,
  setLanguage,
  subscribeLanguage,
} from "./store";
import type { Dictionary, Language } from "./types";

export type { Dictionary, Language } from "./types";

export const DICTIONARIES: Record<Language, Dictionary> = { en, fr };

// Dates and numbers follow the chosen language.
export const LOCALES: Record<Language, string> = { en: "en-GB", fr: "fr-FR" };

// Only says whether the app's provider is present. It never changes, so a
// language switch cannot disturb parts of the page still being hydrated.
const LanguageContext = createContext(false);

const appSnapshot = () => readStoredLanguage() ?? APP_DEFAULT_LANGUAGE;
// null means "still showing the server HTML" (rendering or hydrating).
const serverSnapshot = () => null;
// Components rendered without the provider (tests) stay in English.
const standaloneSnapshot = (): Language => "en";

// Each component subscribes by itself: during hydration it first renders
// like the server (French), then switches to the stored choice. This avoids
// hydration warnings.
export function useI18n() {
  const inApp = useContext(LanguageContext);
  const snapshot = useSyncExternalStore<Language | null>(
    subscribeLanguage,
    inApp ? appSnapshot : standaloneSnapshot,
    inApp ? serverSnapshot : standaloneSnapshot
  );
  const lang = snapshot ?? APP_DEFAULT_LANGUAGE;
  return {
    lang,
    // False until the stored choice is known: wait before loading data.
    ready: snapshot !== null,
    t: DICTIONARIES[lang],
    locale: LOCALES[lang],
    setLanguage,
  };
}

// Keeps <html lang>, the tab title and the description in step.
function DocumentLanguage() {
  const { lang, ready, t } = useI18n();
  // A layout effect runs before any data-loading effect of the page.
  useLayoutEffect(() => {
    if (ready) {
      document.documentElement.lang = lang;
    }
  }, [lang, ready]);
  // React moves these into <head>.
  return (
    <>
      <title>{t.meta.title}</title>
      <meta name="description" content={t.meta.description} />
    </>
  );
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  return (
    <LanguageContext.Provider value={true}>
      <DocumentLanguage />
      {children}
    </LanguageContext.Provider>
  );
}
