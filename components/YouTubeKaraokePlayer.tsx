"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Loader2, Mic2, Volume2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { GuestAvatar } from "@/components/GuestAvatar";

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          videoId?: string;
          width?: string | number;
          height?: string | number;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (event: { target: YTPlayerInstance }) => void;
            onStateChange?: (event: {
              data: number;
              target: YTPlayerInstance;
            }) => void;
            onError?: (event: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState: {
        UNSTARTED: -1;
        ENDED: 0;
        PLAYING: 1;
        PAUSED: 2;
        BUFFERING: 3;
        CUED: 5;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  loadVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  destroy: () => void;
  getPlayerState: () => number;
  getIframe: () => HTMLIFrameElement;
}

export interface YouTubeKaraokePlayerHandle {
  togglePlayPause: () => void;
  play: () => void;
  pause: () => void;
  requestFullscreen: () => void;
}

export interface NowSingingOverlayInfo {
  singerName: string;
  avatarId: string | null;
  songTitle: string;
}

interface YouTubeKaraokePlayerProps {
  videoId: string | null;
  queueItemId: string | null;
  nowSinging?: NowSingingOverlayInfo | null;
  tvMode?: boolean;
  onEnded: (queueItemId: string) => void;
  onError: (queueItemId: string, errorCode: number) => void;
  onPlayStateChange?: (isPlaying: boolean) => void;
}

let ytApiLoadPromise: Promise<void> | null = null;

function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.resolve();
  }
  if (window.YT?.Player) {
    return Promise.resolve();
  }
  if (ytApiLoadPromise) {
    return ytApiLoadPromise;
  }

  ytApiLoadPromise = new Promise<void>((resolve) => {
    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousCallback?.();
      resolve();
    };

    if (
      !document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]'
      )
    ) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.head.appendChild(script);
    } else {
      const poll = setInterval(() => {
        if (window.YT?.Player) {
          clearInterval(poll);
          resolve();
        }
      }, 100);
    }
  });

  return ytApiLoadPromise;
}

export const YouTubeKaraokePlayer = forwardRef<
  YouTubeKaraokePlayerHandle,
  YouTubeKaraokePlayerProps
>(function YouTubeKaraokePlayer(
  {
    videoId,
    queueItemId,
    nowSinging,
    tvMode = false,
    onEnded,
    onError,
    onPlayStateChange,
  },
  ref
) {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerMountRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const readyRef = useRef(false);
  const initializingRef = useRef(false);
  const lastLoadedKeyRef = useRef<string | null>(null);
  const latestPropsRef = useRef({ videoId, queueItemId });
  const callbacksRef = useRef({ onEnded, onError, onPlayStateChange });

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingPlayer, setIsLoadingPlayer] = useState(false);
  const [needsUserInteraction, setNeedsUserInteraction] = useState(false);

  latestPropsRef.current = { videoId, queueItemId };
  callbacksRef.current = { onEnded, onError, onPlayStateChange };

  useImperativeHandle(
    ref,
    () => ({
      play() {
        playerRef.current?.playVideo();
        setNeedsUserInteraction(false);
      },
      pause() {
        playerRef.current?.pauseVideo();
      },
      togglePlayPause() {
        const player = playerRef.current;
        if (!player || !readyRef.current) return;
        const state = player.getPlayerState();
        if (state === 1) {
          player.pauseVideo();
        } else {
          player.playVideo();
          setNeedsUserInteraction(false);
        }
      },
      requestFullscreen() {
        const target =
          playerRef.current?.getIframe?.() ?? containerRef.current;
        if (!target) return;
        if (document.fullscreenElement) {
          void document.exitFullscreen();
        } else if (target.requestFullscreen) {
          void target.requestFullscreen();
        }
      },
    }),
    []
  );

  useEffect(() => {
    return () => {
      readyRef.current = false;
      initializingRef.current = false;
      lastLoadedKeyRef.current = null;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignorar errores al desmontar iframe
        }
        playerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let autoplayCheckTimer: ReturnType<typeof setTimeout> | null = null;

    function scheduleAutoplayCheck() {
      if (autoplayCheckTimer) clearTimeout(autoplayCheckTimer);
      autoplayCheckTimer = setTimeout(() => {
        if (cancelled || !playerRef.current || !readyRef.current) return;
        try {
          const state = playerRef.current.getPlayerState();
          if (state === -1 || state === 5 || state === 2) {
            setNeedsUserInteraction(true);
          }
        } catch {
          // Ignorar
        }
      }, 2500);
    }

    if (!videoId || !queueItemId) {
      lastLoadedKeyRef.current = null;
      setIsPlaying(false);
      setIsLoadingPlayer(false);
      setNeedsUserInteraction(false);
      if (playerRef.current && readyRef.current) {
        try {
          playerRef.current.stopVideo();
        } catch {
          // Ignorar
        }
      }
      return;
    }

    const loadKey = `${queueItemId}:${videoId}`;

    if (playerRef.current && readyRef.current) {
      if (lastLoadedKeyRef.current !== loadKey) {
        lastLoadedKeyRef.current = loadKey;
        setNeedsUserInteraction(false);
        try {
          playerRef.current.loadVideoById(videoId);
          scheduleAutoplayCheck();
        } catch {
          // Ignorar
        }
      }
      return () => {
        if (autoplayCheckTimer) clearTimeout(autoplayCheckTimer);
      };
    }

    if (initializingRef.current) {
      return;
    }

    initializingRef.current = true;
    setIsLoadingPlayer(true);

    async function createPlayer() {
      await loadYouTubeIframeApi();
      if (cancelled) return;
      if (!playerMountRef.current || !window.YT?.Player) {
        initializingRef.current = false;
        setIsLoadingPlayer(false);
        return;
      }

      const initialVideoId = latestPropsRef.current.videoId;
      const initialQueueItemId = latestPropsRef.current.queueItemId;
      if (!initialVideoId || !initialQueueItemId) {
        initializingRef.current = false;
        setIsLoadingPlayer(false);
        return;
      }

      const hostNode = document.createElement("div");
      hostNode.style.width = "100%";
      hostNode.style.height = "100%";
      playerMountRef.current.innerHTML = "";
      playerMountRef.current.appendChild(hostNode);

      lastLoadedKeyRef.current = `${initialQueueItemId}:${initialVideoId}`;

      const player = new window.YT.Player(hostNode, {
        width: "100%",
        height: "100%",
        videoId: initialVideoId,
        playerVars: {
          autoplay: 1,
          rel: 0,
          playsinline: 1,
          fs: 1,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            initializingRef.current = false;
            readyRef.current = true;
            setIsLoadingPlayer(false);

            try {
              const iframe = event.target.getIframe();
              if (iframe) {
                iframe.style.width = "100%";
                iframe.style.height = "100%";
              }
            } catch {
              // Ignorar
            }

            const current = latestPropsRef.current;
            if (!current.videoId || !current.queueItemId) return;

            const currentKey = `${current.queueItemId}:${current.videoId}`;
            if (currentKey !== lastLoadedKeyRef.current) {
              lastLoadedKeyRef.current = currentKey;
              event.target.loadVideoById(current.videoId);
            } else {
              event.target.playVideo();
            }
            scheduleAutoplayCheck();
          },
          onStateChange: (event) => {
            const state = event.data;
            if (state === 1) {
              setIsPlaying(true);
              setIsLoadingPlayer(false);
              setNeedsUserInteraction(false);
              callbacksRef.current.onPlayStateChange?.(true);
            } else if (state === 2 || state === 5 || state === -1) {
              setIsPlaying(false);
              callbacksRef.current.onPlayStateChange?.(false);
            } else if (state === 0) {
              setIsPlaying(false);
              callbacksRef.current.onPlayStateChange?.(false);
              const finishedId = latestPropsRef.current.queueItemId;
              if (finishedId) {
                callbacksRef.current.onEnded(finishedId);
              }
            }
          },
          onError: (event) => {
            setIsPlaying(false);
            setIsLoadingPlayer(false);
            callbacksRef.current.onPlayStateChange?.(false);
            const failedId = latestPropsRef.current.queueItemId;
            if (failedId) {
              callbacksRef.current.onError(failedId, event.data);
            }
          },
        },
      });

      playerRef.current = player;
    }

    void createPlayer();

    return () => {
      cancelled = true;
      if (!playerRef.current) {
        initializingRef.current = false;
      }
      if (autoplayCheckTimer) clearTimeout(autoplayCheckTimer);
    };
  }, [videoId, queueItemId]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-black shadow-2xl ${
        tvMode
          ? "h-full min-h-[260px] w-full flex-1 rounded-2xl border border-white/15"
          : "aspect-video w-full rounded-2xl border border-white/10"
      }`}
    >
      {/* Contenedor siempre montado y visible para el iframe oficial de YouTube */}
      <div
        ref={playerMountRef}
        className={`h-full w-full transition-opacity ${
          videoId ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Overlay "Now singing" (avatar + nombre + título de canción) mientras reproduce */}
      {videoId && nowSinging && (
        <div
          aria-live="polite"
          className={`pointer-events-none absolute z-10 ${
            tvMode
              ? "left-5 top-5 max-w-[min(90%,560px)]"
              : "left-3 top-3 max-w-[min(92%,460px)] sm:left-4 sm:top-4"
          }`}
        >
          <div
            className={`animate-queue-in flex items-center gap-3 rounded-2xl border border-stage/40 bg-black/75 shadow-xl backdrop-blur-md ${
              tvMode ? "px-4 py-3" : "px-3.5 py-2.5"
            }`}
          >
            <GuestAvatar
              avatarId={nowSinging.avatarId}
              name={nowSinging.singerName}
              size={tvMode ? "lg" : "md"}
              className="ring-stage/60"
            />
            <div className="min-w-0">
              <p
                className={`font-extrabold uppercase tracking-[0.18em] text-stage ${
                  tvMode ? "text-xs" : "text-[10px]"
                }`}
              >
                {t.host.nowSingingOverlayLabel}
              </p>
              <p
                className={`truncate font-black leading-tight text-ink ${
                  tvMode ? "text-xl sm:text-2xl" : "text-sm sm:text-base"
                }`}
              >
                {nowSinging.singerName}
              </p>
              <p
                className={`truncate font-medium text-ink-secondary ${
                  tvMode ? "text-sm sm:text-base" : "text-xs"
                }`}
              >
                {nowSinging.songTitle}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Indicador mientras carga la primera instancia del reproductor */}
      {videoId && isLoadingPlayer && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/70">
          <div className="flex items-center gap-2.5 rounded-xl bg-surface/90 px-4 py-2.5 text-sm font-medium text-ink">
            <Loader2
              className="h-4 w-4 animate-spin text-stage"
              aria-hidden="true"
            />
            {t.player.loadingYoutube}
          </div>
        </div>
      )}

      {/* Estado vacío superpuesto cuando no hay canción en reproducción */}
      {!videoId && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-surface to-canvas p-8 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-stage/15 text-stage shadow-lg">
            <Mic2 className="h-10 w-10" aria-hidden="true" />
          </div>
          <p className="mt-5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            {t.player.readyTitle}
          </p>
          <p className="mt-2 max-w-md text-sm text-ink-secondary sm:text-base">
            {t.player.readyBefore}
            <strong className="text-stage">{t.player.readyAction}</strong>
            {t.player.readyAfter}
          </p>
        </div>
      )}

      {/* Aviso si el navegador bloqueó el autoplay inicial con sonido */}
      {videoId && needsUserInteraction && !isPlaying && !isLoadingPlayer && (
        <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center px-4">
          <button
            type="button"
            onClick={() => {
              playerRef.current?.playVideo();
              setNeedsUserInteraction(false);
            }}
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-stage px-5 py-2.5 text-sm font-bold text-canvas shadow-lg transition-transform hover:scale-105 hover:bg-stage-hover"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            {t.player.tapForAudio}
          </button>
        </div>
      )}
    </div>
  );
});
