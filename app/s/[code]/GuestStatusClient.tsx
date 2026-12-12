"use client";

import { Mic2, Sparkles } from "lucide-react";
import { I18nProvider, useI18n } from "@/lib/i18n/I18nProvider";
import { LanguageToggle } from "@/components/LanguageToggle";
import type { Locale } from "@/lib/i18n/dictionary";

interface GuestStatusClientProps {
  variant: "not-found" | "ended";
  code: string;
  sessionName?: string;
  sessionLanguage?: Locale;
}

function GuestStatusInner({
  variant,
  code,
  sessionName,
}: Omit<GuestStatusClientProps, "sessionLanguage">) {
  const { t } = useI18n();

  if (variant === "not-found") {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-6 py-12 text-center">
        <div className="mb-5 flex w-full justify-end">
          <LanguageToggle />
        </div>
        <div className="surface-card w-full rounded-2xl p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-live/15 text-live">
            <Mic2 className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-ink">
            {t.guest.notFoundTitle}
          </h1>
          <p className="mt-2 text-sm text-ink-secondary">
            {t.guest.notFoundBefore}
            <span className="font-mono text-ink">{code}</span>
            {t.guest.notFoundAfter}
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-5 flex w-full justify-end">
        <LanguageToggle />
      </div>
      <div className="surface-card w-full rounded-2xl p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-stage/15 text-stage">
          <Sparkles className="h-7 w-7" aria-hidden="true" />
        </div>
        {sessionName && (
          <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-ink-muted">
            {sessionName}
          </p>
        )}
        <h1 className="mt-3 text-2xl font-bold text-ink">
          {t.guest.endedTitle}
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">{t.guest.endedBody}</p>
      </div>
    </main>
  );
}

export function GuestStatusClient({
  variant,
  code,
  sessionName,
  sessionLanguage,
}: GuestStatusClientProps) {
  return (
    <I18nProvider
      sessionDefaultLocale={sessionLanguage}
      sessionScopeCode={variant === "ended" ? code : undefined}
    >
      <GuestStatusInner
        variant={variant}
        code={code}
        sessionName={sessionName}
      />
    </I18nProvider>
  );
}
