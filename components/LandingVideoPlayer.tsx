"use client";

import { useEffect, useRef, useState } from "react";
import { Captions, Volume2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";

export type CaptionMode = "off" | "es" | "en";

// HLS nativo (.m3u8 + .ts GET 200) primero para iOS/iPhone + MP4 Main@3.1 limpio para desktop/Android/fallback
const VIDEO_HLS_SRC = "/landing-video/index.m3u8";
const VIDEO_MP4_SRC = "/landing-video-ios.mp4";
const POSTER_SRC = "/landing-poster.jpg";
const SUBS_ES_SRC = "/landing-subs-es.vtt";
const SUBS_EN_SRC = "/landing-subs-en.vtt";

export function LandingVideoPlayer() {
  const { t } = useI18n();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [captionMode, setCaptionMode] = useState<CaptionMode>("off");

  // Asegurar compatibilidad inline en WebViews de iOS sin tocar src ni interrumpir el gesto de play
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "true");
  }, []);

  // Sincronizar modo de subtítulos <track kind="captions"> (apagado por defecto)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const applyTrackModes = () => {
      const tracks = video.textTracks;
      if (!tracks) return;
      for (let i = 0; i < tracks.length; i++) {
        const track = tracks[i];
        const targetMode: TextTrackMode =
          captionMode !== "off" && track.language === captionMode
            ? "showing"
            : "disabled";
        if (track.mode !== targetMode) {
          track.mode = targetMode;
        }
      }
    };

    applyTrackModes();
    video.addEventListener("loadedmetadata", applyTrackModes);
    video.textTracks?.addEventListener?.("addtrack", applyTrackModes);

    return () => {
      video.removeEventListener("loadedmetadata", applyTrackModes);
      video.textTracks?.removeEventListener?.("addtrack", applyTrackModes);
    };
  }, [captionMode]);

  const captionOptions: Array<{ mode: CaptionMode; label: string }> = [
    { mode: "off", label: t.landing.ccOff },
    { mode: "es", label: t.landing.ccEs },
    { mode: "en", label: t.landing.ccEn },
  ];

  return (
    <div className="rounded-2xl border border-white/12 bg-surface shadow-2xl">
      <span id="landing-video-label" className="sr-only">
        {t.landing.videoTitle}
      </span>
      <div className="aspect-video w-full overflow-hidden rounded-t-2xl bg-black">
        <video
          ref={videoRef}
          controls
          playsInline
          preload="metadata"
          poster={POSTER_SRC}
          width={1280}
          height={720}
          aria-labelledby="landing-video-label"
          className="block h-full w-full bg-black object-contain"
        >
          <source src={VIDEO_HLS_SRC} type="application/vnd.apple.mpegurl" />
          <source src={VIDEO_MP4_SRC} type="video/mp4" />
          <track
            kind="captions"
            src={SUBS_ES_SRC}
            srcLang="es"
            label="Español"
          />
          <track
            kind="captions"
            src={SUBS_EN_SRC}
            srcLang="en"
            label="English"
          />
        </video>
      </div>

      {/* Barra inferior con nota de audio y selector visible de subtítulos CC (Off / ES / EN) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-2xl border-t border-white/10 bg-canvas/85 px-4 py-3">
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
                aria-pressed={active}
                onClick={() => setCaptionMode(opt.mode)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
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
