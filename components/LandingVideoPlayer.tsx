"use client";

import { useEffect, useRef, useState } from "react";
import { Captions, Film, Mic2, Play, Volume2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";

export type CaptionMode = "off" | "es" | "en";

interface LandingVideoPlayerProps {
  videoAvailable: boolean;
  posterAvailable: boolean;
  subsEsAvailable: boolean;
  subsEnAvailable: boolean;
}

export function LandingVideoPlayer({
  videoAvailable: initialVideoAvailable,
  posterAvailable: initialPosterAvailable,
  subsEsAvailable: initialSubsEsAvailable,
  subsEnAvailable: initialSubsEnAvailable,
}: LandingVideoPlayerProps) {
  const { t } = useI18n();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [captionMode, setCaptionMode] = useState<CaptionMode>("off");
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoAvailable, setVideoAvailable] = useState(initialVideoAvailable);
  const [posterAvailable, setPosterAvailable] = useState(initialPosterAvailable);
  const [subsEsAvailable, setSubsEsAvailable] = useState(initialSubsEsAvailable);
  const [subsEnAvailable, setSubsEnAvailable] = useState(initialSubsEnAvailable);

  // Respaldo ligero con HEAD por si el entorno serverless no expuso public/ en disco
  useEffect(() => {
    let cancelled = false;
    async function probe(url: string, setter: (ok: boolean) => void) {
      try {
        const res = await fetch(url, { method: "HEAD" });
        if (!cancelled && res.ok) setter(true);
      } catch {
        // Mantener placeholder sin romper nada
      }
    }
    if (!initialVideoAvailable) void probe("/landing-video.mp4", setVideoAvailable);
    if (!initialPosterAvailable) void probe("/landing-poster.jpg", setPosterAvailable);
    if (!initialSubsEsAvailable) void probe("/landing-subs-es.vtt", setSubsEsAvailable);
    if (!initialSubsEnAvailable) void probe("/landing-subs-en.vtt", setSubsEnAvailable);
    return () => {
      cancelled = true;
    };
  }, [
    initialVideoAvailable,
    initialPosterAvailable,
    initialSubsEsAvailable,
    initialSubsEnAvailable,
  ]);

  const showRealVideo = videoAvailable && !videoFailed;

  // Sincronizar modo de subtítulos <track kind="captions"> (default: Off)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const applyTrackModes = () => {
      const tracks = video.textTracks;
      if (!tracks) return;
      for (let i = 0; i < tracks.length; i++) {
        const track = tracks[i];
        if (captionMode === "off") {
          track.mode = "disabled";
        } else if (track.language === captionMode) {
          track.mode = "showing";
        } else {
          track.mode = "disabled";
        }
      }
    };

    applyTrackModes();
    video.addEventListener("loadedmetadata", applyTrackModes);
    return () => {
      video.removeEventListener("loadedmetadata", applyTrackModes);
    };
  }, [captionMode, showRealVideo]);

  const captionOptions: Array<{
    mode: CaptionMode;
    label: string;
    disabled?: boolean;
  }> = [
    { mode: "off", label: t.landing.ccOff },
    {
      mode: "es",
      label: t.landing.ccEs,
      disabled: showRealVideo && !subsEsAvailable,
    },
    {
      mode: "en",
      label: t.landing.ccEn,
      disabled: showRealVideo && !subsEnAvailable,
    },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-white/12 bg-surface shadow-2xl">
      <div className="relative aspect-video w-full bg-black">
        {showRealVideo ? (
          <video
            ref={videoRef}
            controls
            playsInline
            preload="metadata"
            poster={posterAvailable ? "/landing-poster.jpg" : undefined}
            onError={() => setVideoFailed(true)}
            aria-label={t.landing.videoTitle}
            className="h-full w-full object-cover"
          >
            <source src="/landing-video.mp4" type="video/mp4" />
            {subsEsAvailable && (
              <track
                kind="captions"
                src="/landing-subs-es.vtt"
                srcLang="es"
                label="Español"
              />
            )}
            {subsEnAvailable && (
              <track
                kind="captions"
                src="/landing-subs-en.vtt"
                srcLang="en"
                label="English"
              />
            )}
          </video>
        ) : (
          <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#1b1428] via-surface to-[#16131c] p-6 text-center sm:p-10">
            {posterAvailable && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src="/landing-poster.jpg"
                alt={t.landing.videoTitle}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
              />
            )}
            <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-stage/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -right-16 h-56 w-56 rounded-full bg-live/15 blur-3xl" />

            <div className="relative z-10 flex flex-col items-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-stage/35 bg-stage/15 px-3 py-1 text-xs font-bold uppercase tracking-widest text-stage">
                <Film className="h-3.5 w-3.5" aria-hidden="true" />
                {t.landing.videoPlaceholderBadge}
              </span>

              <div className="mt-5 flex h-16 w-16 items-center justify-center rounded-full border border-stage/40 bg-stage/20 text-stage shadow-lg shadow-stage/20 sm:h-20 sm:w-20">
                <Play className="ml-1 h-7 w-7 fill-stage sm:h-9 sm:w-9" aria-hidden="true" />
              </div>

              <h2 className="mt-4 max-w-md text-lg font-extrabold tracking-tight text-ink sm:text-2xl">
                {t.landing.videoPlaceholderTitle}
              </h2>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-ink-secondary sm:text-sm">
                {t.landing.videoPlaceholderSubtitle}
              </p>

              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-canvas/70 px-3.5 py-1.5 text-xs text-ink-secondary">
                <Mic2 className="h-3.5 w-3.5 text-stage" aria-hidden="true" />
                <span>{t.landing.videoAudioNote}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Barra inferior con nota de audio y selector visible de subtítulos CC (Off / ES / EN) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-canvas/85 px-4 py-3">
        <div className="flex items-center gap-2 text-xs text-ink-secondary">
          <Volume2 className="h-4 w-4 shrink-0 text-stage" aria-hidden="true" />
          <span>{t.landing.videoAudioNote}</span>
        </div>

        <div
          role="group"
          aria-label={t.landing.ccLabel}
          className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-surface p-1"
        >
          <span className="inline-flex items-center gap-1 px-2 text-xs font-bold uppercase tracking-wider text-ink-muted">
            <Captions className="h-3.5 w-3.5 text-stage" aria-hidden="true" />
            {t.landing.ccLabel}
          </span>
          {captionOptions.map((opt) => {
            const active = captionMode === opt.mode;
            return (
              <button
                key={opt.mode}
                type="button"
                disabled={opt.disabled}
                aria-pressed={active}
                onClick={() => setCaptionMode(opt.mode)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  active
                    ? "bg-stage text-canvas"
                    : "text-ink-secondary hover:bg-elevated hover:text-ink"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
