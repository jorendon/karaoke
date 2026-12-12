"use client";

import Link from "next/link";
import { ArrowRight, Mic2, ShieldAlert } from "lucide-react";
import { I18nProvider, useI18n } from "@/lib/i18n/I18nProvider";
import { LanguageToggle } from "@/components/LanguageToggle";
import type { Locale } from "@/lib/i18n/dictionary";

function HostUnauthorizedContent({ code }: { code: string }) {
  const { t } = useI18n();

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-6 flex w-full justify-end">
        <LanguageToggle />
      </div>

      <div className="surface-card w-full rounded-2xl p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-stage/15 text-stage">
          <ShieldAlert className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-ink">
          {t.host.unauthorizedTitle}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
          {t.host.unauthorizedBody}
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href={`/s/${code}`}
            className="btn-party inline-flex items-center justify-center gap-2 rounded-xl bg-stage px-5 py-3 text-sm font-bold text-canvas hover:bg-stage-hover"
          >
            <Mic2 className="h-4 w-4" aria-hidden="true" />
            {t.host.unauthorizedGuestCta}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          <Link
            href="/"
            className="btn-party inline-flex items-center justify-center rounded-xl border border-white/10 bg-surface px-5 py-3 text-sm font-semibold text-ink hover:bg-elevated"
          >
            {t.host.startNewSession}
          </Link>
        </div>
      </div>
    </main>
  );
}

export function HostUnauthorizedClient({
  code,
  sessionLanguage,
}: {
  code: string;
  sessionLanguage: Locale;
}) {
  return (
    <I18nProvider sessionDefaultLocale={sessionLanguage}>
      <HostUnauthorizedContent code={code} />
    </I18nProvider>
  );
}
