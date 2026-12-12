"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DICTIONARY,
  normalizeLocale,
  type Locale,
  type TranslationDictionary,
} from "./dictionary";

const STORAGE_KEY_GLOBAL = "karaoke_lang";

interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: TranslationDictionary;
}

const I18nContext = createContext<I18nContextValue>({
  locale: "es",
  setLocale: () => {},
  t: DICTIONARY.es,
});

interface I18nProviderProps {
  children: ReactNode;
  /**
   * Idioma inicial sugerido por la sesión (ej. la página del invitado arranca
   * en el idioma del anfitrión salvo override en ?lang= o selección del propio invitado).
   */
  sessionDefaultLocale?: Locale;
  /**
   * Clave de sesión opcional (para que cada invitado pueda cambiar su idioma
   * independientemente en su dispositivo sin quedar atrapado en el idioma global previo).
   */
  sessionScopeCode?: string;
  /**
   * Callback opcional al cambiar el idioma (ej. el anfitrión actualiza `sessions.language`).
   */
  onLocaleChange?: (next: Locale) => void;
}

function getSessionStorageKey(scopeCode: string): string {
  return `karaoke_lang_session_${scopeCode}`;
}

export function I18nProvider({
  children,
  sessionDefaultLocale,
  sessionScopeCode,
  onLocaleChange,
}: I18nProviderProps) {
  const [locale, setLocaleState] = useState<Locale>(
    sessionDefaultLocale ?? "es"
  );

  // Resolver prioridad en cliente tras hidratación:
  // 1) ?lang=en|es override
  // 2) localStorage (por sesión en vista invitado; global en landing/host)
  // 3) sessionDefaultLocale (si se pasó en invitado) o navigator.language (English -> en, else es)
  useEffect(() => {
    let resolved: Locale | null = null;

    try {
      const params = new URLSearchParams(window.location.search);
      resolved = normalizeLocale(params.get("lang"));
    } catch {
      // Ignorar
    }

    if (!resolved) {
      try {
        if (sessionScopeCode) {
          const perSession = normalizeLocale(
            window.localStorage.getItem(getSessionStorageKey(sessionScopeCode))
          );
          if (perSession) {
            resolved = perSession;
          }
        } else {
          const saved = normalizeLocale(
            window.localStorage.getItem(STORAGE_KEY_GLOBAL)
          );
          if (saved) {
            resolved = saved;
          }
        }
      } catch {
        // Ignorar si localStorage no está disponible
      }
    }

    if (!resolved) {
      if (sessionDefaultLocale) {
        resolved = sessionDefaultLocale;
      } else {
        const browserLang =
          typeof navigator !== "undefined" ? navigator.language : "";
        resolved = browserLang.toLowerCase().startsWith("en") ? "en" : "es";
      }
    }

    setLocaleState(resolved);
    if (typeof document !== "undefined") {
      document.documentElement.lang = resolved;
    }
  }, [sessionDefaultLocale, sessionScopeCode]);

  const setLocale = useCallback(
    (next: Locale) => {
      setLocaleState(next);
      if (typeof document !== "undefined") {
        document.documentElement.lang = next;
      }
      try {
        window.localStorage.setItem(STORAGE_KEY_GLOBAL, next);
        if (sessionScopeCode) {
          window.localStorage.setItem(
            getSessionStorageKey(sessionScopeCode),
            next
          );
        }
      } catch {
        // Ignorar
      }
      onLocaleChange?.(next);
    },
    [sessionScopeCode, onLocaleChange]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      t: DICTIONARY[locale],
    }),
    [locale, setLocale]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
