"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  HelpCircle,
  Lightbulb,
  Loader2,
  Mic2,
  QrCode,
  Smartphone,
  Sparkles,
  Tv,
} from "lucide-react";
import { I18nProvider, useI18n } from "@/lib/i18n/I18nProvider";
import { LanguageToggle } from "@/components/LanguageToggle";
import { LandingVideoPlayer } from "@/components/LandingVideoPlayer";

interface LandingAssetsStatus {
  videoAvailable: boolean;
  posterAvailable: boolean;
  subsEsAvailable: boolean;
  subsEnAvailable: boolean;
}

function LandingContent({ assets }: { assets: LandingAssetsStatus }) {
  const router = useRouter();
  const { locale, t } = useI18n();

  const [creating, setCreating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleStartSession() {
    if (creating) return;
    setCreating(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: locale }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        hostUrl?: string;
        session?: { code?: string };
        error?: string;
      };

      if (!response.ok) {
        if (response.status === 429) {
          setErrorMessage(data.error || t.landing.rateLimitFallback);
        } else {
          setErrorMessage(data.error || t.landing.createErrorFallback);
        }
        setCreating(false);
        return;
      }

      const targetUrl =
        data.hostUrl || (data.session?.code ? `/host/${data.session.code}` : null);

      if (!targetUrl) {
        setErrorMessage(t.landing.createErrorFallback);
        setCreating(false);
        return;
      }

      router.push(targetUrl);
    } catch {
      setErrorMessage(t.landing.createErrorFallback);
      setCreating(false);
    }
  }

  const steps = [
    {
      icon: Tv,
      title: t.landing.step1Title,
      desc: t.landing.step1Desc,
    },
    {
      icon: QrCode,
      title: t.landing.step2Title,
      desc: t.landing.step2Desc,
    },
    {
      icon: Smartphone,
      title: t.landing.step3Title,
      desc: t.landing.step3Desc,
    },
  ];

  const faqs = [
    { q: t.landing.faq1Q, a: t.landing.faq1A },
    { q: t.landing.faq2Q, a: t.landing.faq2A },
    { q: t.landing.faq3Q, a: t.landing.faq3A },
  ];

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      {/* Encabezado público limpio (sin enlaces de login/admin) */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stage/15 text-stage ring-1 ring-stage/30">
              <Mic2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="block text-base font-extrabold tracking-tight text-ink sm:text-lg">
                {t.brand.name}
              </span>
              <span className="block text-[11px] font-medium uppercase tracking-widest text-stage">
                {t.brand.tagline}
              </span>
            </div>
          </div>

          <LanguageToggle />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
        {/* Hero */}
        <section className="mx-auto max-w-4xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-stage/30 bg-stage/10 px-3.5 py-1.5 text-xs font-semibold text-stage">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {t.landing.heroBadge}
          </span>

          <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-6xl">
            {t.landing.heroHeadline}
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
            {t.landing.heroSubheadline}
          </p>

          {/* Video explicativo en el hero */}
          <div className="mt-8 text-left">
            <LandingVideoPlayer
              videoAvailable={assets.videoAvailable}
              posterAvailable={assets.posterAvailable}
              subsEsAvailable={assets.subsEsAvailable}
              subsEnAvailable={assets.subsEnAvailable}
            />
          </div>

          {/* CTA principal justo debajo del video */}
          <div className="mt-7 flex flex-col items-center">
            <button
              type="button"
              disabled={creating}
              onClick={() => void handleStartSession()}
              className="btn-party inline-flex w-full max-w-sm items-center justify-center gap-3 rounded-2xl bg-stage px-8 py-4 text-lg font-extrabold text-canvas shadow-xl shadow-stage/25 hover:bg-stage-hover disabled:cursor-not-allowed disabled:opacity-65 sm:w-auto sm:min-w-[290px]"
            >
              {creating ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  <span>{t.landing.ctaCreating}</span>
                </>
              ) : (
                <>
                  <Mic2 className="h-5 w-5" aria-hidden="true" />
                  <span>{t.landing.ctaStartSession}</span>
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </>
              )}
            </button>

            <p className="mt-3 text-xs text-ink-muted sm:text-sm">
              {t.landing.ctaHint}
            </p>

            {errorMessage && (
              <div
                role="alert"
                className="animate-toast-in mt-4 flex max-w-xl items-start gap-2.5 rounded-2xl border border-live/35 bg-live/15 px-4 py-3 text-left text-sm font-medium text-live"
              >
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
            )}
          </div>
        </section>

        {/* Cómo funciona (3 pasos) */}
        <section aria-labelledby="how-it-works-heading" className="mt-16 sm:mt-20">
          <div className="text-center">
            <h2
              id="how-it-works-heading"
              className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl"
            >
              {t.landing.howItWorksTitle}
            </h2>
            <p className="mt-2 text-sm text-ink-secondary sm:text-base">
              {t.landing.howItWorksSubtitle}
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <article
                  key={step.title}
                  className="surface-card flex flex-col rounded-2xl p-6"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-stage/15 text-stage">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                    {step.desc}
                  </p>
                </article>
              );
            })}
          </div>

          {/* Setup tip */}
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-stage/30 bg-stage/10 px-5 py-4 text-sm text-ink">
            <Lightbulb
              className="mt-0.5 h-5 w-5 shrink-0 text-stage"
              aria-hidden="true"
            />
            <p className="leading-relaxed font-medium">{t.landing.setupTip}</p>
          </div>
        </section>

        {/* Preguntas frecuentes */}
        <section aria-labelledby="faq-heading" className="mt-16 sm:mt-20">
          <div className="flex items-center justify-center gap-2 text-center">
            <HelpCircle className="h-6 w-6 text-stage" aria-hidden="true" />
            <h2
              id="faq-heading"
              className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl"
            >
              {t.landing.faqTitle}
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {faqs.map((item) => (
              <div
                key={item.q}
                className="surface-card rounded-2xl p-5"
              >
                <h3 className="text-base font-bold text-ink">{item.q}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer legal YouTube */}
      <footer className="border-t border-white/10 bg-surface/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-center text-xs text-ink-muted sm:flex-row sm:px-6 sm:text-left">
          <p>{t.landing.footerYoutubeNotice}</p>
          <a
            href="https://www.youtube.com/t/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-ink-secondary transition-colors hover:text-stage"
          >
            <span>{t.landing.footerYoutubeTerms}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </footer>
    </div>
  );
}

export function LandingClient({ assets }: { assets: LandingAssetsStatus }) {
  return (
    <I18nProvider>
      <LandingContent assets={assets} />
    </I18nProvider>
  );
}
