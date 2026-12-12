"use client";

import { useI18n } from "@/lib/i18n/I18nProvider";
import type { Locale } from "@/lib/i18n/dictionary";

interface LanguageToggleProps {
  className?: string;
}

const OPTIONS: Locale[] = ["es", "en"];

export function LanguageToggle({ className = "" }: LanguageToggleProps) {
  const { locale, setLocale, t } = useI18n();

  return (
    <div
      role="group"
      aria-label={t.langToggle.ariaLabel}
      className={`inline-flex items-center rounded-xl border border-white/15 bg-surface p-0.5 text-xs font-bold ${className}`}
    >
      {OPTIONS.map((code) => {
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLocale(code)}
            aria-pressed={active}
            className={`rounded-lg px-2.5 py-1 uppercase tracking-wider transition-colors ${
              active
                ? "bg-stage text-canvas shadow-sm"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            {code.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
