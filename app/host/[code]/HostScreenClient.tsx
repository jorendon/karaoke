"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Disc3,
  Expand,
  Flame,
  ListMusic,
  Loader2,
  Maximize2,
  Mic2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  PartyPopper,
  Pause,
  Play,
  Plus,
  PowerOff,
  QrCode,
  Radio,
  Search,
  Shuffle,
  SkipForward,
  Sparkles,
  Tv,
  X,
} from "lucide-react";
import type { AppLocale, QueueItem, Song } from "@/lib/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useSessionQueueRealtime } from "@/hooks/useSessionQueueRealtime";
import {
  YouTubeKaraokePlayer,
  type YouTubeKaraokePlayerHandle,
} from "@/components/YouTubeKaraokePlayer";
import { SessionQrCard } from "@/components/SessionQrCard";
import { ShareSessionButton } from "@/components/ShareSessionButton";
import { CatalogSearchWidget } from "@/components/CatalogSearchWidget";
import { SoundEqualizer } from "@/components/SoundEqualizer";
import { PartyBurst } from "@/components/PartyBurst";
import { GuestAvatar } from "@/components/GuestAvatar";
import { LanguageToggle } from "@/components/LanguageToggle";
import { I18nProvider, useI18n } from "@/lib/i18n/I18nProvider";
import { formatMessage, type Locale } from "@/lib/i18n/dictionary";

interface HostScreenClientProps {
  sessionId: string;
  code: string;
  name: string;
  initialIsActive: boolean;
  expiresAt: string;
  initialLanguage: AppLocale;
  initialQueue: QueueItem[];
  publicUrl: string;
  qrDataUrl: string;
  hostDisplayName: string;
  isAuthenticatedHost: boolean;
}

function HostScreenInner({
  sessionId,
  code,
  name,
  initialIsActive,
  expiresAt,
  initialQueue,
  publicUrl,
  qrDataUrl,
  hostDisplayName,
  isAuthenticatedHost,
}: Omit<HostScreenClientProps, "initialLanguage">) {
  const { locale, t } = useI18n();

  const {
    playingItem,
    pendingItems,
    historyItems,
    isActive,
    setIsActive,
    connected,
    refreshQueue,
  } = useSessionQueueRealtime({
    sessionId,
    sessionCode: code,
    initialItems: initialQueue,
    initialIsActive,
    expiresAt,
  });

  const playerRef = useRef<YouTubeKaraokePlayerHandle | null>(null);
  const tvControlsRef = useRef<HTMLDivElement | null>(null);
  const tvTopExitRef = useRef<HTMLButtonElement | null>(null);
  const tvModeRef = useRef(false);
  const tvHistoryPushedRef = useRef(false);
  const advancingRef = useRef(false);
  const lastHandledItemRef = useRef<string | null>(null);

  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [advancing, setAdvancing] = useState(false);
  const [shuffling, setShuffling] = useState(false);
  const [closing, setClosing] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showQueueDrawer, setShowQueueDrawer] = useState(true);
  const [showQrDrawer, setShowQrDrawer] = useState(true);
  const [tvMode, setTvMode] = useState(false);
  const [isAppFullscreen, setIsAppFullscreen] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [hostRequestName, setHostRequestName] = useState(hostDisplayName);
  const previousPlayingIdRef = useRef<string | null>(playingItem?.id ?? null);
  const [toast, setToast] = useState<{
    type: "info" | "error" | "success";
    text: string;
  } | null>(null);

  const showToast = useCallback(
    (type: "info" | "error" | "success", text: string) => {
      setToast({ type, text });
    },
    []
  );

  const cleanTvQueryParams = useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.has("tv") || params.has("mode")) {
        params.delete("tv");
        params.delete("mode");
        const nextSearch = params.toString();
        const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
        window.history.replaceState(window.history.state, "", cleanUrl);
      }
    } catch {
      // Ignorar si history.replaceState no está disponible
    }
  }, []);

  const pushTvHistoryEntry = useCallback(() => {
    if (typeof window === "undefined" || tvHistoryPushedRef.current) return;
    try {
      const currentState =
        window.history.state && typeof window.history.state === "object"
          ? (window.history.state as Record<string, unknown>)
          : {};
      window.history.pushState(
        { ...currentState, karaokeTvMode: true },
        "",
        window.location.href
      );
      tvHistoryPushedRef.current = true;
    } catch {
      // Ignorar si history.pushState falla
    }
  }, []);

  // Mantener ref sincronizada con tvMode para listeners (popstate, teclado)
  useEffect(() => {
    tvModeRef.current = tvMode;
  }, [tvMode]);

  // Soportar apertura directa en Modo TV con ?tv=1 o ?mode=tv SOLO en pantallas grandes (TV/tablet/desktop).
  // En teléfonos (< 768px) nunca persistir Modo TV al recargar: limpiar query y mostrar vista normal.
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const requestedTv =
        params.get("tv") === "1" || params.get("mode") === "tv";
      if (!requestedTv) return;

      const isPhoneViewport = window.innerWidth < 768;
      if (isPhoneViewport) {
        cleanTvQueryParams();
        return;
      }

      tvModeRef.current = true;
      pushTvHistoryEntry();
      setTvMode(true);
    } catch {
      // Ignorar si no hay window.location
    }
  }, [cleanTvQueryParams, pushTvHistoryEntry]);

  // Celebrar suavemente cada vez que arranca un nuevo cantante en el escenario
  useEffect(() => {
    const currentId = playingItem?.id ?? null;
    if (currentId && previousPlayingIdRef.current !== currentId) {
      if (previousPlayingIdRef.current !== null) {
        setBurstKey((prev) => prev + 1);
      }
    }
    previousPlayingIdRef.current = currentId;
  }, [playingItem?.id]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Sincronizar estado de pantalla completa de la app completa
  useEffect(() => {
    const syncFullscreen = () => {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
      };
      setIsAppFullscreen(
        Boolean(doc.fullscreenElement || doc.webkitFullscreenElement)
      );
    };

    syncFullscreen();
    document.addEventListener("fullscreenchange", syncFullscreen);
    document.addEventListener("webkitfullscreenchange", syncFullscreen);
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreen);
      document.removeEventListener("webkitfullscreenchange", syncFullscreen);
    };
  }, []);

  const toggleAppFullscreen = useCallback(async () => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const rootEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };

    try {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } else {
        if (rootEl.requestFullscreen) {
          await rootEl.requestFullscreen();
        } else if (rootEl.webkitRequestFullscreen) {
          await rootEl.webkitRequestFullscreen();
        } else {
          showToast("info", t.host.fullscreenUnsupported);
        }
      }
    } catch {
      showToast("info", t.host.fullscreenFailed);
    }
  }, [showToast, t.host.fullscreenFailed, t.host.fullscreenUnsupported]);

  const enterTvMode = useCallback(() => {
    setShowSearchModal(false);
    if (!tvModeRef.current) {
      tvModeRef.current = true;
      pushTvHistoryEntry();
    }
    setTvMode(true);
    // Intento silencioso de pantalla completa SOLO en pantallas grandes (TV/desktop),
    // nunca en teléfono para no ocultar controles del sistema ni encerrar al usuario.
    try {
      if (typeof window !== "undefined" && window.innerWidth >= 768) {
        const doc = document as Document & {
          webkitFullscreenElement?: Element | null;
        };
        const rootEl = document.documentElement as HTMLElement & {
          webkitRequestFullscreen?: () => Promise<void> | void;
        };
        if (!doc.fullscreenElement && !doc.webkitFullscreenElement) {
          if (rootEl.requestFullscreen) {
            void Promise.resolve(rootEl.requestFullscreen()).catch(() => {});
          } else if (rootEl.webkitRequestFullscreen) {
            void Promise.resolve(rootEl.webkitRequestFullscreen()).catch(
              () => {}
            );
          }
        }
      }
    } catch {
      // No bloquear Modo TV si el navegador restringe Fullscreen API
    }
  }, [pushTvHistoryEntry]);

  const exitTvMode = useCallback(
    (options?: { fromPopState?: boolean }) => {
      tvModeRef.current = false;
      setTvMode(false);
      try {
        const doc = document as Document & {
          webkitFullscreenElement?: Element | null;
          webkitExitFullscreen?: () => Promise<void> | void;
        };
        if (doc.fullscreenElement || doc.webkitFullscreenElement) {
          if (doc.exitFullscreen) {
            void Promise.resolve(doc.exitFullscreen()).catch(() => {});
          } else if (doc.webkitExitFullscreen) {
            void Promise.resolve(doc.webkitExitFullscreen()).catch(() => {});
          }
        }
      } catch {
        // Ignorar
      }

      if (typeof window !== "undefined") {
        const stateObj =
          window.history.state && typeof window.history.state === "object"
            ? (window.history.state as { karaokeTvMode?: boolean })
            : null;
        const shouldPopHistory =
          !options?.fromPopState &&
          tvHistoryPushedRef.current &&
          Boolean(stateObj?.karaokeTvMode);

        tvHistoryPushedRef.current = false;

        if (shouldPopHistory) {
          try {
            window.history.back();
          } catch {
            cleanTvQueryParams();
          }
        } else {
          cleanTvQueryParams();
        }
      }
    },
    [cleanTvQueryParams]
  );

  // Botón Atrás del navegador / teléfono sale del Modo TV sin abandonar la sesión
  useEffect(() => {
    function handlePopState() {
      if (tvModeRef.current) {
        tvHistoryPushedRef.current = false;
        exitTvMode({ fromPopState: true });
      } else {
        cleanTvQueryParams();
      }
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [cleanTvQueryParams, exitTvMode]);

  const toggleTvMode = useCallback(() => {
    if (tvModeRef.current) {
      exitTvMode();
    } else {
      enterTvMode();
    }
  }, [enterTvMode, exitTvMode]);

  // Al entrar en Modo TV, enfocar el primer botón grande habilitado (en TV) o el botón Salir superior
  useEffect(() => {
    if (!tvMode) return;
    const rafId = requestAnimationFrame(() => {
      const container = tvControlsRef.current;
      const toolbarButtons = container
        ? Array.from(
            container.querySelectorAll<HTMLButtonElement>(
              "button:not(:disabled)"
            )
          )
        : [];
      if (typeof window !== "undefined" && window.innerWidth < 768) {
        tvTopExitRef.current?.focus();
      } else {
        (toolbarButtons[0] ?? tvTopExitRef.current)?.focus();
      }
    });
    return () => cancelAnimationFrame(rafId);
  }, [tvMode]);

  const advanceQueue = useCallback(
    async (
      markAs: "played" | "skipped" = "played",
      expectedItemId?: string
    ) => {
      if (advancingRef.current) return;
      if (expectedItemId && lastHandledItemRef.current === expectedItemId) {
        return;
      }

      advancingRef.current = true;
      if (expectedItemId) {
        lastHandledItemRef.current = expectedItemId;
      }
      setAdvancing(true);

      try {
        const response = await fetch(
          `/api/sessions/${code}/queue/advance?lang=${locale}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ markAs }),
          }
        );

        if (!response.ok) {
          const data = (await response.json().catch(() => ({}))) as {
            error?: string;
          };
          showToast("error", data.error || t.host.toastAdvanceError);
        }
        await refreshQueue();
      } catch {
        showToast("error", t.host.toastAdvanceNetworkError);
      } finally {
        advancingRef.current = false;
        setAdvancing(false);
      }
    },
    [
      code,
      locale,
      refreshQueue,
      showToast,
      t.host.toastAdvanceError,
      t.host.toastAdvanceNetworkError,
    ]
  );

  useEffect(() => {
    if (!isActive) return;
    if (!playingItem && pendingItems.length > 0 && !advancingRef.current) {
      void advanceQueue("played");
    }
  }, [isActive, playingItem, pendingItems.length, advanceQueue]);

  const handleVideoEnded = useCallback(
    (finishedItemId: string) => {
      void advanceQueue("played", finishedItemId);
    },
    [advanceQueue]
  );

  const handleVideoError = useCallback(
    (failedItemId: string, errorCode: number) => {
      showToast(
        "error",
        formatMessage(t.host.toastVideoError, { code: errorCode })
      );
      void advanceQueue("skipped", failedItemId);
    },
    [advanceQueue, showToast, t.host.toastVideoError]
  );

  // Escuchar comandos enviados desde el control remoto móvil (/remote/[code])
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    const channel = supabase
      .channel(`karaoke-remote-${sessionId}`)
      .on("broadcast", { event: "remote-command" }, ({ payload }) => {
        const command = (payload as { command?: string } | null)?.command;
        if (!command) return;

        if (command === "toggle-play") {
          playerRef.current?.togglePlayPause();
        } else if (command === "play") {
          playerRef.current?.play();
        } else if (command === "pause") {
          playerRef.current?.pause();
        } else if (command === "toggle-queue") {
          setShowQueueDrawer((prev) => !prev);
        } else if (command === "toggle-qr") {
          setShowQrDrawer((prev) => !prev);
        } else if (command === "cinema-mode") {
          setShowQueueDrawer(false);
          setShowQrDrawer(false);
        } else if (command === "show-panels") {
          setShowQueueDrawer(true);
          setShowQrDrawer(true);
        }
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [sessionId]);

  // Atajos de teclado y control remoto de Smart TV (Samsung Tizen, LG webOS, Android TV)
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") {
        return;
      }

      const key = event.key;
      const codeNum = event.keyCode;

      // Navegación con flechas y salida con Escape/Back/Return en Modo TV
      if (tvMode) {
        if (
          key === "Escape" ||
          key === "Backspace" ||
          key === "GoBack" ||
          key === "BrowserBack" ||
          codeNum === 10009 || // Samsung Tizen Return
          codeNum === 461 // LG webOS Back
        ) {
          event.preventDefault();
          exitTvMode();
          return;
        }

        if (
          key === "ArrowRight" ||
          key === "ArrowDown" ||
          key === "ArrowLeft" ||
          key === "ArrowUp"
        ) {
          const container = tvControlsRef.current;
          const toolbarButtons = container
            ? Array.from(
                container.querySelectorAll<HTMLButtonElement>(
                  "button:not(:disabled)"
                )
              )
            : [];
          const topExitBtn =
            tvTopExitRef.current && !tvTopExitRef.current.disabled
              ? tvTopExitRef.current
              : null;
          const allButtons = topExitBtn
            ? [...toolbarButtons, topExitBtn]
            : toolbarButtons;

          if (allButtons.length > 0) {
            event.preventDefault();
            const activeEl = document.activeElement as HTMLButtonElement | null;

            if (key === "ArrowUp" && topExitBtn && activeEl !== topExitBtn) {
              topExitBtn.focus();
              return;
            }
            if (
              key === "ArrowDown" &&
              activeEl === topExitBtn &&
              toolbarButtons.length > 0
            ) {
              toolbarButtons[0]?.focus();
              return;
            }

            const currentIdx = activeEl ? allButtons.indexOf(activeEl) : -1;
            const step = key === "ArrowRight" || key === "ArrowDown" ? 1 : -1;
            const nextIdx =
              currentIdx === -1
                ? 0
                : (currentIdx + step + allButtons.length) % allButtons.length;
            allButtons[nextIdx]?.focus();
            return;
          }
        }
      }

      if (key === "t" || key === "T") {
        event.preventDefault();
        toggleTvMode();
        return;
      }

      const isSpaceOnFocusedTvButton =
        key === " " &&
        tvMode &&
        target instanceof HTMLButtonElement &&
        (Boolean(tvControlsRef.current?.contains(target)) ||
          target === tvTopExitRef.current);

      if (
        key === "MediaPlayPause" ||
        key === "MediaPlay" ||
        key === "MediaPause" ||
        codeNum === 415 ||
        codeNum === 19 ||
        codeNum === 10252 ||
        (key === " " && !showSearchModal && !isSpaceOnFocusedTvButton)
      ) {
        event.preventDefault();
        playerRef.current?.togglePlayPause();
        return;
      }

      if (
        key === "MediaTrackNext" ||
        key === "MediaFastForward" ||
        codeNum === 417 ||
        key === "n" ||
        key === "N"
      ) {
        event.preventDefault();
        void advanceQueue("played");
        return;
      }

      if (key === "f" || key === "F") {
        event.preventDefault();
        void toggleAppFullscreen();
      } else if (!tvMode && (key === "q" || key === "Q")) {
        event.preventDefault();
        setShowQrDrawer((prev) => !prev);
      } else if (!tvMode && (key === "c" || key === "C")) {
        event.preventDefault();
        setShowQueueDrawer((prev) => !prev);
      } else if (!tvMode && (key === "m" || key === "M")) {
        event.preventDefault();
        setShowQueueDrawer((prevQ) => {
          const next = !(prevQ || showQrDrawer);
          setShowQrDrawer(next);
          return next;
        });
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    advanceQueue,
    exitTvMode,
    showQrDrawer,
    showSearchModal,
    toggleAppFullscreen,
    toggleTvMode,
    tvMode,
  ]);

  async function handleItemAction(
    itemId: string,
    action: "up" | "down" | "remove" | "skip" | "play-now"
  ) {
    setBusyActionId(itemId);
    try {
      const response = await fetch(`/api/queue/${itemId}?lang=${locale}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        showToast("error", data.error || t.host.toastUpdateQueueError);
        return;
      }

      if (action === "play-now") {
        lastHandledItemRef.current = null;
      }
      await refreshQueue();
    } catch {
      showToast("error", t.host.toastUpdateQueueNetworkError);
    } finally {
      setBusyActionId(null);
    }
  }

  async function handleHostAddSong(
    song: Song
  ): Promise<{ ok: boolean; message?: string }> {
    try {
      const response = await fetch(`/api/sessions/${code}/queue`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          youtubeVideoId: song.youtube_video_id,
          title: song.title,
          artist: song.artist,
          requestedBy:
            hostRequestName.trim() || hostDisplayName || t.host.hostFallback,
          language: locale,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        queuePosition?: number;
        error?: string;
      };
      if (!response.ok) {
        return {
          ok: false,
          message: data.error || t.host.toastAddSongError,
        };
      }
      showToast(
        "success",
        formatMessage(t.host.toastAddSongSuccess, {
          title: song.title,
          pos: data.queuePosition ?? 1,
        })
      );
      await refreshQueue();
      return { ok: true };
    } catch {
      return { ok: false, message: t.host.toastAddSongNetworkError };
    }
  }

  async function handleShuffleQueue() {
    if (pendingItems.length <= 1 || shuffling) return;
    setShuffling(true);
    try {
      const response = await fetch(
        `/api/sessions/${code}/queue/shuffle?lang=${locale}`,
        {
          method: "POST",
        }
      );
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        showToast("error", data.error || t.host.toastShuffleError);
        return;
      }
      showToast("success", t.host.toastShuffleSuccess);
      await refreshQueue();
    } catch {
      showToast("error", t.host.toastShuffleNetworkError);
    } finally {
      setShuffling(false);
    }
  }

  async function handleCloseSession() {
    const confirmed = window.confirm(
      formatMessage(t.host.closeSessionConfirm, { name })
    );
    if (!confirmed) return;

    setClosing(true);
    try {
      const response = await fetch(`/api/sessions/${code}/close?lang=${locale}`, {
        method: "POST",
      });
      if (response.ok) {
        setIsActive(false);
        showToast("info", t.host.sessionClosedToast);
      } else {
        showToast("error", t.host.closeSessionError);
      }
    } finally {
      setClosing(false);
    }
  }

  const totalInQueue = pendingItems.length + (playingItem ? 1 : 0);
  const currentSingerName =
    playingItem?.requested_by || t.host.guestFallback;
  const shortGuestUrl = publicUrl.replace(/^https?:\/\//, "");
  const tvUpcomingItems = pendingItems.slice(1, 5);
  const tvExtraCount = Math.max(0, pendingItems.length - 5);

  return (
    <div
      data-tv-mode={tvMode ? "true" : "false"}
      className={
        tvMode
          ? "tv-mode-root fixed inset-0 z-40 flex h-dvh w-screen flex-col overflow-y-auto bg-canvas px-3 pb-4 pt-[max(0.75rem,env(safe-area-inset-top))] lg:overflow-hidden lg:p-4"
          : "min-h-dvh bg-canvas px-4 py-4 sm:px-6 lg:px-8"
      }
    >
      <PartyBurst triggerKey={burstKey} />
      <div
        className={
          tvMode
            ? "flex min-h-full w-full flex-col lg:h-full lg:min-h-0"
            : "mx-auto max-w-[1720px]"
        }
      >
        {/* Barra superior fija en Modo TV: botón grande "Salir del Modo TV" siempre visible en la esquina superior */}
        {tvMode && (
          <div
            data-tv-top-bar="true"
            className="sticky top-0 z-50 mb-3 flex shrink-0 items-center justify-between gap-3 rounded-2xl border border-white/15 bg-surface/95 px-3 py-2 shadow-xl backdrop-blur-md"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-stage/15 px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider text-stage">
                <Tv className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.host.tvModeButton}</span>
              </span>
              <span className="hidden truncate text-sm font-bold text-ink sm:inline">
                {name}
              </span>
              <span className="hidden shrink-0 rounded-lg border border-stage/30 bg-canvas px-2 py-0.5 font-mono text-xs font-black uppercase tracking-widest text-stage sm:inline-block">
                {code}
              </span>
            </div>

            <button
              ref={tvTopExitRef}
              type="button"
              onClick={() => exitTvMode()}
              title={t.host.tvModeExitTitle}
              data-tv-mode-top-exit="true"
              data-tv-mode-exit="true"
              className="tv-focusable btn-party inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl border-2 border-stage bg-stage px-4 py-2.5 text-sm font-black text-canvas shadow-lg shadow-stage/30 hover:bg-stage-hover sm:px-5 sm:text-base"
            >
              <Minimize2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{t.host.tvModeExitButton}</span>
            </button>
          </div>
        )}

        {/* Barra superior (oculta en Modo TV para cero menús pequeños) */}
        <header
          className={
            tvMode
              ? "hidden"
              : "mb-4 flex flex-wrap items-center justify-between gap-3"
          }
        >
          <div className="flex items-center gap-3">
            <Link
              href={isAuthenticatedHost ? "/dashboard" : "/"}
              className="btn-party inline-flex items-center gap-2 rounded-xl border border-white/10 bg-surface px-3.5 py-2 text-sm font-medium text-ink-secondary hover:border-white/20 hover:bg-elevated hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {isAuthenticatedHost ? t.host.backDashboard : t.host.backHome}
            </Link>
            <div className="hidden items-center gap-2 sm:flex">
              <PartyPopper className="h-5 w-5 text-stage" aria-hidden="true" />
              <span className="text-lg font-bold tracking-tight text-ink">
                {name}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Botón grande y destacado de Modo TV */}
            <button
              type="button"
              onClick={enterTvMode}
              title={t.host.tvModeEnterTitle}
              data-tv-mode-button="true"
              className="tv-focusable btn-party inline-flex items-center gap-2 rounded-xl bg-stage px-4 py-2 text-sm font-extrabold text-canvas shadow-lg shadow-stage/25 hover:bg-stage-hover"
            >
              <Tv className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.host.tvModeButton}</span>
            </button>

            {/* Botón Compartir sesión (Web Share API + fallback portapapeles) */}
            <ShareSessionButton
              code={code}
              name={name}
              publicUrl={publicUrl}
              variant="primary"
              onResult={(status, message) => {
                showToast(status === "error" ? "error" : "success", message);
              }}
            />

            <button
              type="button"
              onClick={() => setShowQueueDrawer((prev) => !prev)}
              aria-pressed={showQueueDrawer}
              title={
                showQueueDrawer ? t.host.hideQueueTitle : t.host.showQueueTitle
              }
              className={`btn-party inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                showQueueDrawer
                  ? "border-stage/40 bg-stage/15 text-stage"
                  : "border-white/10 bg-surface text-ink-secondary hover:border-white/20 hover:bg-elevated hover:text-ink"
              }`}
            >
              {showQueueDrawer ? (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {formatMessage(t.host.queueButton, {
                  count: pendingItems.length,
                })}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowQrDrawer((prev) => !prev)}
              aria-pressed={showQrDrawer}
              title={showQrDrawer ? t.host.hideQrTitle : t.host.showQrTitle}
              className={`btn-party inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                showQrDrawer
                  ? "border-stage/40 bg-stage/15 text-stage"
                  : "border-white/10 bg-surface text-ink-secondary hover:border-white/20 hover:bg-elevated hover:text-ink"
              }`}
            >
              <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.host.qrButton}</span>
              {showQrDrawer ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            {showQueueDrawer || showQrDrawer ? (
              <button
                type="button"
                onClick={() => {
                  setShowQueueDrawer(false);
                  setShowQrDrawer(false);
                }}
                title={t.host.expandVideoTitle}
                className="btn-party hidden items-center gap-1.5 rounded-xl border border-white/10 bg-surface px-3 py-1.5 text-xs font-semibold text-ink-secondary hover:border-white/20 hover:bg-elevated hover:text-ink sm:inline-flex"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t.host.expandVideo}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setShowQueueDrawer(true);
                  setShowQrDrawer(true);
                }}
                title={t.host.showPanelsTitle}
                className="btn-party hidden items-center gap-1.5 rounded-xl border border-stage/40 bg-stage/15 px-3 py-1.5 text-xs font-semibold text-stage hover:bg-stage/25 sm:inline-flex"
              >
                {t.host.showPanels}
              </button>
            )}

            <button
              type="button"
              onClick={() => void toggleAppFullscreen()}
              aria-pressed={isAppFullscreen}
              title={
                isAppFullscreen
                  ? t.host.fullscreenExitTitle
                  : t.host.fullscreenEnterTitle
              }
              className={`btn-party inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                isAppFullscreen
                  ? "border-stage/40 bg-stage/15 text-stage"
                  : "border-white/15 bg-elevated text-ink hover:border-stage/40 hover:bg-hover"
              }`}
            >
              {isAppFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.host.fullscreenExit}</span>
                </>
              ) : (
                <>
                  <Expand className="h-3.5 w-3.5 text-stage" aria-hidden="true" />
                  <span>{t.host.fullscreenEnter}</span>
                </>
              )}
            </button>

            <span
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                connected
                  ? "bg-ok/15 text-ok"
                  : "bg-elevated text-ink-secondary"
              }`}
            >
              <Radio
                className={`h-3.5 w-3.5 ${connected ? "animate-pulse" : ""}`}
                aria-hidden="true"
              />
              {connected ? t.host.live : t.host.connecting}
            </span>

            {!isActive && (
              <span className="rounded-xl bg-live/15 px-3 py-1.5 text-xs font-semibold text-live">
                {t.host.sessionEndedBadge}
              </span>
            )}

            <LanguageToggle />
          </div>
        </header>

        {/* Aviso prominente si la sesión terminó o expiró (12h) */}
        {!isActive && !tvMode && (
          <div
            role="status"
            className="animate-toast-in mb-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-live/35 bg-live/15 px-5 py-4"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-live"
                aria-hidden="true"
              />
              <div>
                <p className="text-base font-bold text-ink">
                  {t.host.sessionEndedTitle}
                </p>
                <p className="mt-0.5 text-sm text-ink-secondary">
                  {t.host.sessionEndedDescription}
                </p>
              </div>
            </div>
            <Link
              href="/"
              className="btn-party inline-flex items-center gap-2 rounded-xl bg-stage px-4 py-2.5 text-sm font-bold text-canvas hover:bg-stage-hover"
            >
              <Mic2 className="h-4 w-4" aria-hidden="true" />
              {t.host.startNewSession}
            </Link>
          </div>
        )}

        {/* Notificación flotante */}
        {toast && (
          <div
            role="status"
            className={`animate-toast-in flex items-center justify-between gap-3 rounded-xl border px-4 py-3 font-medium ${
              tvMode ? "mb-3 text-base" : "mb-4 text-sm"
            } ${
              toast.type === "error"
                ? "border-live/30 bg-live/15 text-live"
                : toast.type === "success"
                  ? "border-ok/30 bg-ok/15 text-ok"
                  : "border-stage/30 bg-stage/15 text-stage"
            }`}
          >
            <div className="flex items-center gap-2">
              {toast.type === "error" ? (
                <AlertTriangle
                  className="h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <CheckCircle2
                  className="h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span>{toast.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label={t.host.closeToastAriaLabel}
              className="rounded p-1 hover:bg-black/20"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Layout principal: en modo normal (Cola+QR izquierda | Video derecha); en Modo TV (Video gigante + controles grandes | Cola grande + QR esquina) */}
        <div
          className={
            tvMode
              ? "flex flex-1 flex-col gap-3 lg:h-full lg:min-h-0 lg:flex-row lg:items-stretch lg:gap-4"
              : "flex flex-col gap-5 lg:flex-row lg:items-start"
          }
        >
          {/* COLUMNA IZQUIERDA PLEGABLE (modo normal) — Cola arriba + QR debajo */}
          <div
            className={`order-2 flex-col gap-5 lg:order-1 lg:w-[350px] lg:shrink-0 xl:w-[380px] ${
              !tvMode && (showQueueDrawer || showQrDrawer) ? "flex" : "hidden"
            }`}
          >
            {/* DRAWER 1 — La cola */}
            <aside
              aria-label={t.host.queueAriaLabel}
              className={`surface-card flex-col rounded-2xl p-5 ${
                showQueueDrawer ? "flex" : "hidden"
              }`}
            >
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3.5">
                <div className="flex items-center gap-2">
                  <ListMusic
                    className="h-5 w-5 text-stage"
                    aria-hidden="true"
                  />
                  <h2 className="text-base font-bold uppercase tracking-wider text-ink">
                    {formatMessage(t.host.queueHeading, {
                      count: pendingItems.length,
                    })}
                  </h2>
                </div>

                <div className="flex items-center gap-1.5">
                  {pendingItems.length > 1 && (
                    <button
                      type="button"
                      disabled={shuffling}
                      onClick={() => {
                        setBurstKey((prev) => prev + 1);
                        void handleShuffleQueue();
                      }}
                      title={t.host.shuffleTitle}
                      aria-label={t.host.shuffleAriaLabel}
                      className="btn-party inline-flex items-center gap-1 rounded-lg border border-white/10 bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink-secondary hover:border-stage/40 hover:bg-elevated hover:text-ink disabled:opacity-40"
                    >
                      {shuffling ? (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Shuffle
                          className="h-3.5 w-3.5 text-stage"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  )}
                  {isActive && (
                    <button
                      type="button"
                      onClick={() => setShowSearchModal(true)}
                      className="btn-party inline-flex items-center gap-1 rounded-lg bg-stage px-3 py-1.5 text-xs font-bold text-canvas hover:bg-stage-hover"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.host.addButton}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowQueueDrawer(false)}
                    title={t.host.hideQueueTitle}
                    aria-label={t.host.hideQueueTitle}
                    className="btn-party rounded-lg border border-white/10 bg-surface p-1.5 text-ink-muted hover:bg-elevated hover:text-ink"
                  >
                    <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Ahora suena */}
              <div className="mt-4">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-stage">
                  <SoundEqualizer
                    active={Boolean(playingItem && isVideoPlaying)}
                    size="sm"
                  />
                  {t.host.nowPlayingLabel}
                </p>
                {playingItem ? (
                  <div className="animate-queue-in mt-2 rounded-xl border border-stage/30 bg-stage/10 p-3.5">
                    <p className="line-clamp-2 text-base font-bold leading-snug text-ink">
                      {playingItem.title}
                    </p>
                    {playingItem.artist && (
                      <p className="mt-0.5 truncate text-sm text-ink-secondary">
                        {playingItem.artist}
                      </p>
                    )}
                    <div className="mt-2.5 flex items-center gap-2 text-xs font-semibold text-stage">
                      <GuestAvatar
                        avatarId={playingItem.avatar_id}
                        name={currentSingerName}
                        size="xs"
                      />
                      <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{currentSingerName}</span>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 rounded-xl bg-canvas/60 px-3.5 py-3 text-sm text-ink-muted">
                    {t.host.noSongPlaying}
                  </p>
                )}
              </div>

              {/* Lista numerada de pendientes */}
              <div
                className={`mt-5 overflow-y-auto pr-1 ${
                  showQrDrawer ? "max-h-[38vh]" : "max-h-[65vh]"
                }`}
              >
                <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">
                  {formatMessage(t.host.upNextHeading, {
                    count: pendingItems.length,
                  })}
                </p>

                {pendingItems.length === 0 ? (
                  <div className="mt-2 rounded-xl border border-dashed border-white/10 bg-canvas/40 px-4 py-6 text-center text-sm text-ink-muted">
                    {t.host.emptyQueueBefore}
                    <strong className="text-ink">
                      {t.host.emptyQueueAction}
                    </strong>
                    .
                  </div>
                ) : (
                  <ol className="mt-2 space-y-2">
                    {pendingItems.map((item, idx) => {
                      const isBusy = busyActionId === item.id;
                      const singerName =
                        item.requested_by || t.host.guestFallback;

                      return (
                        <li
                          key={item.id}
                          className="animate-queue-in rounded-xl border border-white/10 bg-canvas/75 p-3 transition-colors hover:border-white/20"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 items-start gap-2.5">
                              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-elevated font-mono text-xs font-bold text-stage">
                                {idx + 1}
                              </span>
                              <div className="min-w-0">
                                <p className="line-clamp-2 text-sm font-semibold leading-snug text-ink">
                                  {item.title}
                                </p>
                                {item.artist && (
                                  <p className="truncate text-xs text-ink-secondary">
                                    {item.artist}
                                  </p>
                                )}
                                <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                                  <GuestAvatar
                                    avatarId={item.avatar_id}
                                    name={singerName}
                                    size="xs"
                                  />
                                  <span className="truncate">{singerName}</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Controles del anfitrión ↑ ↓ ▶ ✕ */}
                          <div className="mt-2.5 flex items-center justify-end gap-1.5 border-t border-white/5 pt-2">
                            <button
                              type="button"
                              disabled={isBusy || idx === 0}
                              onClick={() => handleItemAction(item.id, "up")}
                              title={t.host.moveUpTitle}
                              aria-label={`${t.host.moveUpTitle}: ${item.title}`}
                              className="btn-party rounded-lg border border-white/10 bg-surface p-1.5 text-ink-secondary hover:bg-elevated hover:text-ink disabled:opacity-30"
                            >
                              <ArrowUp className="h-4 w-4" aria-hidden="true" />
                            </button>

                            <button
                              type="button"
                              disabled={
                                isBusy || idx === pendingItems.length - 1
                              }
                              onClick={() => handleItemAction(item.id, "down")}
                              title={t.host.moveDownTitle}
                              aria-label={`${t.host.moveDownTitle}: ${item.title}`}
                              className="btn-party rounded-lg border border-white/10 bg-surface p-1.5 text-ink-secondary hover:bg-elevated hover:text-ink disabled:opacity-30"
                            >
                              <ArrowDown
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleItemAction(item.id, "play-now")
                              }
                              title={t.host.playNowTitle}
                              aria-label={`${t.host.playNowTitle}: ${item.title}`}
                              className="btn-party rounded-lg border border-stage/30 bg-stage/10 p-1.5 text-stage hover:bg-stage/20 disabled:opacity-30"
                            >
                              <Play className="h-4 w-4" aria-hidden="true" />
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleItemAction(item.id, "remove")
                              }
                              title={t.host.removeTitle}
                              aria-label={`${t.host.removeTitle}: ${item.title}`}
                              className="btn-party rounded-lg border border-live/25 bg-live/10 p-1.5 text-live hover:bg-live/20 disabled:opacity-30"
                            >
                              <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}

                {/* Sección colapsable "Ya sonaron" */}
                <div className="mt-5 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowHistory((prev) => !prev)}
                    className="flex w-full items-center justify-between text-xs font-semibold uppercase tracking-widest text-ink-muted hover:text-ink-secondary"
                  >
                    <span>
                      {formatMessage(t.host.historyHeading, {
                        count: historyItems.length,
                      })}
                    </span>
                    {showHistory ? (
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>

                  {showHistory && (
                    <ul className="mt-2.5 space-y-1.5">
                      {historyItems.length === 0 ? (
                        <li className="text-xs text-ink-muted">
                          {t.host.historyEmpty}
                        </li>
                      ) : (
                        historyItems.map((item) => {
                          const singerName =
                            item.requested_by || t.host.guestFallback;
                          return (
                            <li
                              key={item.id}
                              className="flex items-center justify-between gap-2 rounded-lg bg-canvas/50 px-3 py-2 text-xs text-ink-muted"
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <GuestAvatar
                                  avatarId={item.avatar_id}
                                  name={singerName}
                                  size="xs"
                                />
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-ink-secondary">
                                    {item.title}
                                  </p>
                                  <p className="truncate">{singerName}</p>
                                </div>
                              </div>
                              <span className="shrink-0 rounded bg-elevated px-1.5 py-0.5 text-[10px]">
                                {item.status === "skipped"
                                  ? t.host.statusSkipped
                                  : t.host.statusPlayed}
                              </span>
                            </li>
                          );
                        })
                      )}
                    </ul>
                  )}
                </div>
              </div>
            </aside>

            {/* DRAWER 2 (debajo de la cola) — Panel de la sesión + QR */}
            <aside
              aria-label={t.host.qrPanelAriaLabel}
              className={`surface-card flex-col justify-between gap-5 rounded-2xl p-5 ${
                showQrDrawer ? "flex" : "hidden"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg border border-white/10 bg-canvas px-2.5 py-1 font-mono text-xs font-semibold text-stage">
                      {code}
                    </span>
                    <span className="rounded-lg bg-elevated px-2.5 py-1 text-xs font-semibold text-ink-secondary">
                      {formatMessage(t.host.inQueueCount, {
                        count: totalInQueue,
                      })}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowQrDrawer(false)}
                    title={t.host.hideQrTitle}
                    aria-label={t.host.hideQrTitle}
                    className="btn-party rounded-lg border border-white/10 bg-surface p-1.5 text-ink-muted hover:bg-elevated hover:text-ink"
                  >
                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-4">
                  <SessionQrCard
                    code={code}
                    name={name}
                    initialPublicUrl={publicUrl}
                    initialQrDataUrl={qrDataUrl}
                    compact
                  />
                </div>
              </div>

              <div className="space-y-2.5 border-t border-white/10 pt-4">
                {isActive && (
                  <button
                    type="button"
                    onClick={() => setShowSearchModal(true)}
                    className="btn-party flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:border-white/20 hover:bg-elevated"
                  >
                    <Search className="h-4 w-4 text-stage" aria-hidden="true" />
                    {t.host.searchAndAddButton}
                  </button>
                )}

                {isActive ? (
                  <button
                    type="button"
                    onClick={handleCloseSession}
                    disabled={closing}
                    className="btn-party flex w-full items-center justify-center gap-2 rounded-xl border border-live/30 bg-live/10 px-4 py-2.5 text-sm font-semibold text-live hover:bg-live/20 disabled:opacity-50"
                  >
                    {closing ? (
                      <>
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                        {t.host.closingSession}
                      </>
                    ) : (
                      <>
                        <PowerOff className="h-4 w-4" aria-hidden="true" />
                        {t.host.closeSessionButton}
                      </>
                    )}
                  </button>
                ) : (
                  <div className="rounded-xl border border-live/30 bg-live/10 px-4 py-2.5 text-center text-sm font-semibold text-live">
                    {t.host.sessionEndedTitle}
                  </div>
                )}
              </div>
            </aside>
          </div>

          {/* COLUMNA DERECHA (normal) / IZQUIERDA GIGANTE (Modo TV) — Reproductor YouTube + Controles */}
          <main
            className={
              tvMode
                ? "order-1 flex min-h-0 min-w-0 flex-1 flex-col gap-3"
                : `order-1 flex min-w-0 flex-1 flex-col gap-5 lg:order-2 ${
                    !showQueueDrawer && !showQrDrawer
                      ? "mx-auto w-full max-w-[1440px]"
                      : ""
                  }`
            }
          >
            <YouTubeKaraokePlayer
              ref={playerRef}
              videoId={playingItem?.youtube_video_id ?? null}
              queueItemId={playingItem?.id ?? null}
              tvMode={tvMode}
              nowSinging={
                playingItem
                  ? {
                      singerName: currentSingerName,
                      avatarId: playingItem.avatar_id,
                      songTitle: playingItem.title,
                    }
                  : null
              }
              onEnded={handleVideoEnded}
              onError={handleVideoError}
              onPlayStateChange={setIsVideoPlaying}
            />

            {tvMode ? (
              /* Controles mínimos y grandes navegables con control remoto (flechas + Enter) */
              <section
                aria-label={t.host.tvModeControlsAria}
                className="shrink-0 rounded-2xl border border-white/15 bg-surface/95 p-3 shadow-xl"
              >
                <div
                  ref={tvControlsRef}
                  role="toolbar"
                  aria-label={t.host.tvModeControlsAria}
                  data-tv-controls="true"
                  className="grid grid-cols-2 gap-3 xl:grid-cols-4"
                >
                  <button
                    type="button"
                    disabled={!playingItem}
                    onClick={() => playerRef.current?.togglePlayPause()}
                    className="tv-focusable btn-party flex min-h-[60px] items-center justify-center gap-2.5 rounded-2xl border-2 border-white/15 bg-elevated px-5 py-3.5 text-lg font-extrabold text-ink hover:bg-hover disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isVideoPlaying ? (
                      <>
                        <Pause
                          className="h-6 w-6 shrink-0 text-stage"
                          aria-hidden="true"
                        />
                        <span>{t.host.pauseButton}</span>
                      </>
                    ) : (
                      <>
                        <Play
                          className="h-6 w-6 shrink-0 text-stage"
                          aria-hidden="true"
                        />
                        <span>{t.host.resumeButton}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={
                      advancing || (!playingItem && pendingItems.length === 0)
                    }
                    onClick={() => void advanceQueue("played")}
                    className="tv-focusable btn-party flex min-h-[60px] items-center justify-center gap-2.5 rounded-2xl bg-stage px-5 py-3.5 text-lg font-extrabold text-canvas hover:bg-stage-hover disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {advancing ? (
                      <Loader2
                        className="h-6 w-6 shrink-0 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <SkipForward
                        className="h-6 w-6 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span>{t.host.nextButton}</span>
                  </button>

                  <ShareSessionButton
                    code={code}
                    name={name}
                    publicUrl={publicUrl}
                    variant="tv"
                    onResult={(status, message) => {
                      showToast(
                        status === "error" ? "error" : "success",
                        message
                      );
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => exitTvMode()}
                    title={t.host.tvModeExitTitle}
                    data-tv-mode-exit="true"
                    className="tv-focusable btn-party flex min-h-[60px] items-center justify-center gap-2.5 rounded-2xl border-2 border-white/20 bg-canvas px-5 py-3.5 text-lg font-extrabold text-ink hover:border-stage/50 hover:bg-elevated"
                  >
                    <Minimize2
                      className="h-6 w-6 shrink-0 text-stage"
                      aria-hidden="true"
                    />
                    <span>{t.host.tvModeExitButton}</span>
                  </button>
                </div>

                <p className="mt-2.5 hidden text-center text-xs font-medium tracking-wide text-ink-muted sm:block">
                  {t.host.tvModeRemoteHint}
                </p>
              </section>
            ) : (
              /* Info actual (avatar + cantante grande) + Aviso neón del próximo cantante + Controles */
              <section className="surface-card rounded-2xl p-6">
                <div className="flex flex-col gap-5">
                  <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 xl:items-stretch">
                    {/* Quién está cantando ahora */}
                    <div className="flex flex-col justify-center rounded-2xl border border-stage/25 bg-canvas/70 p-4 sm:p-5 xl:col-span-7">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="inline-flex items-center gap-2 rounded-full bg-stage/15 px-3 py-1 text-xs font-bold uppercase tracking-widest text-stage">
                          {playingItem ? (
                            <Disc3
                              className={`h-4 w-4 ${isVideoPlaying ? "animate-spin-slow" : ""}`}
                              aria-hidden="true"
                            />
                          ) : (
                            <Mic2 className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {playingItem
                            ? t.host.singingNowBadge
                            : t.host.standbyBadge}
                        </span>
                        {playingItem && (
                          <SoundEqualizer active={isVideoPlaying} size="md" />
                        )}
                      </div>

                      {playingItem ? (
                        <div className="mt-3 flex items-center gap-4">
                          <GuestAvatar
                            avatarId={playingItem.avatar_id}
                            name={currentSingerName}
                            size="xl"
                            className="ring-stage/60"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-2xl font-black tracking-tight text-stage sm:text-3xl lg:text-4xl">
                              {currentSingerName}
                            </p>
                            <h1 className="mt-1 line-clamp-2 text-lg font-bold leading-snug text-ink sm:text-xl lg:text-2xl">
                              {playingItem.title}
                            </h1>
                            {playingItem.artist && (
                              <p className="mt-0.5 truncate text-sm text-ink-secondary sm:text-base">
                                {playingItem.artist}
                              </p>
                            )}
                          </div>
                        </div>
                      ) : (
                        <>
                          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                            {name}
                          </h1>
                          <p className="mt-1 text-sm text-ink-secondary sm:text-base">
                            {t.host.standbyHint}
                          </p>
                        </>
                      )}
                    </div>

                    {/* Aviso de neón llamativo para el siguiente en cantar */}
                    {pendingItems[0] ? (
                      <div
                        aria-live="polite"
                        className="neon-next-box flex flex-col justify-center rounded-2xl p-4 sm:p-5 xl:col-span-5"
                      >
                        <p className="neon-next-label flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.18em]">
                          <Sparkles
                            className="h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                          {t.host.nextUpNeonLabel}
                        </p>
                        <div className="mt-2.5 flex items-center gap-3">
                          <GuestAvatar
                            avatarId={pendingItems[0].avatar_id}
                            name={
                              pendingItems[0].requested_by ||
                              t.host.guestFallback
                            }
                            size="lg"
                            className="ring-cyan-400/70"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="neon-next-name truncate text-2xl font-black uppercase tracking-wide sm:text-3xl">
                              {pendingItems[0].requested_by ||
                                t.host.guestFallback}
                            </p>
                            <p className="mt-1 line-clamp-1 text-sm font-semibold text-cyan-100/90 sm:text-base">
                              {pendingItems[0].title}
                              {pendingItems[0].artist
                                ? ` — ${pendingItems[0].artist}`
                                : ""}
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col justify-center rounded-2xl border border-dashed border-white/15 bg-canvas/50 p-4 text-center sm:p-5 xl:col-span-5">
                        <p className="text-xs font-bold uppercase tracking-widest text-ink-muted">
                          {t.host.nextUpEmptyLabel}
                        </p>
                        <p className="mt-1.5 text-base font-semibold text-ink-secondary">
                          {t.host.nextUpEmptyPrompt}
                        </p>
                        <p className="mt-1 text-xs text-ink-muted">
                          {t.host.nextUpEmptyHint}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Controles grandes legibles desde lejos */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <button
                      type="button"
                      disabled={!playingItem}
                      onClick={() => playerRef.current?.togglePlayPause()}
                      className="btn-party flex items-center justify-center gap-2.5 rounded-2xl border border-white/15 bg-elevated px-5 py-4 text-base font-bold text-ink hover:bg-hover disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {isVideoPlaying ? (
                        <>
                          <Pause
                            className="h-5 w-5 text-stage"
                            aria-hidden="true"
                          />
                          {t.host.pauseButton}
                        </>
                      ) : (
                        <>
                          <Play
                            className="h-5 w-5 text-stage"
                            aria-hidden="true"
                          />
                          {t.host.resumeButton}
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={
                        advancing || (!playingItem && pendingItems.length === 0)
                      }
                      onClick={() => void advanceQueue("played")}
                      className="btn-party flex items-center justify-center gap-2.5 rounded-2xl bg-stage px-5 py-4 text-base font-bold text-canvas hover:bg-stage-hover disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {advancing ? (
                        <Loader2
                          className="h-5 w-5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <SkipForward className="h-5 w-5" aria-hidden="true" />
                      )}
                      {t.host.nextButton}
                    </button>

                    <button
                      type="button"
                      disabled={!playingItem}
                      onClick={() => playerRef.current?.requestFullscreen()}
                      className="btn-party flex items-center justify-center gap-2.5 rounded-2xl border border-white/15 bg-elevated px-5 py-4 text-base font-bold text-ink hover:bg-hover disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Maximize2
                        className="h-5 w-5 text-stage"
                        aria-hidden="true"
                      />
                      {t.host.videoOnlyButton}
                    </button>

                    <button
                      type="button"
                      onClick={enterTvMode}
                      title={t.host.tvModeEnterTitle}
                      className="tv-focusable btn-party flex items-center justify-center gap-2.5 rounded-2xl border border-stage/45 bg-stage/15 px-5 py-4 text-base font-extrabold text-stage hover:bg-stage/25"
                    >
                      <Tv className="h-5 w-5" aria-hidden="true" />
                      {t.host.tvModeButton}
                    </button>
                  </div>
                </div>
              </section>
            )}
          </main>

          {/* COLUMNA DERECHA EN MODO TV — Cola gigante legible de lejos + QR y código enorme en esquina */}
          {tvMode && (
            <aside
              aria-label={t.host.queueAriaLabel}
              data-tv-sidebar="true"
              className="order-2 flex min-h-0 w-full shrink-0 flex-col gap-3 lg:w-[370px] xl:w-[420px] 2xl:w-[460px]"
            >
              {/* Panel de cola de letra grande sin menús pequeños */}
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-white/15 bg-surface/95 p-4 shadow-xl">
                <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <ListMusic
                      className="h-6 w-6 shrink-0 text-stage"
                      aria-hidden="true"
                    />
                    <h2 className="text-lg font-black uppercase tracking-wider text-ink xl:text-xl">
                      {formatMessage(t.host.tvModeQueueTitle, {
                        count: pendingItems.length,
                      })}
                    </h2>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wider ${
                      connected
                        ? "bg-ok/15 text-ok"
                        : "bg-elevated text-ink-secondary"
                    }`}
                  >
                    <Radio
                      className={`h-3.5 w-3.5 ${connected ? "animate-pulse" : ""}`}
                      aria-hidden="true"
                    />
                    {connected ? t.host.live : t.host.connecting}
                  </span>
                </div>

                {!isActive && (
                  <div
                    role="status"
                    className="mt-3 shrink-0 rounded-xl border border-live/40 bg-live/15 px-3.5 py-2.5 text-sm font-bold text-live"
                  >
                    {t.host.sessionEndedTitle}
                  </div>
                )}

                <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-0.5">
                  {/* Cantando ahora */}
                  <div className="shrink-0 rounded-2xl border border-stage/35 bg-canvas/85 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-stage">
                        {playingItem ? (
                          <Disc3
                            className={`h-4 w-4 ${isVideoPlaying ? "animate-spin-slow" : ""}`}
                            aria-hidden="true"
                          />
                        ) : (
                          <Mic2 className="h-4 w-4" aria-hidden="true" />
                        )}
                        {playingItem
                          ? t.host.singingNowBadge
                          : t.host.standbyBadge}
                      </span>
                      {playingItem && (
                        <SoundEqualizer active={isVideoPlaying} size="sm" />
                      )}
                    </div>

                    {playingItem ? (
                      <div className="mt-2 flex items-center gap-3">
                        <GuestAvatar
                          avatarId={playingItem.avatar_id}
                          name={currentSingerName}
                          size="lg"
                          className="shrink-0 ring-stage/70"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-2xl font-black leading-tight text-stage xl:text-3xl">
                            {currentSingerName}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-base font-bold leading-snug text-ink xl:text-lg">
                            {playingItem.title}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 text-base font-semibold text-ink-secondary">
                        {t.host.standbyHint}
                      </p>
                    )}
                  </div>

                  {/* Próximo cantante (aviso neón grande) */}
                  {pendingItems[0] ? (
                    <div
                      aria-live="polite"
                      className="neon-next-box shrink-0 rounded-2xl p-3.5"
                    >
                      <p className="neon-next-label flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.18em]">
                        <Sparkles
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        {t.host.nextUpNeonLabel}
                      </p>
                      <div className="mt-2 flex items-center gap-3">
                        <GuestAvatar
                          avatarId={pendingItems[0].avatar_id}
                          name={
                            pendingItems[0].requested_by || t.host.guestFallback
                          }
                          size="lg"
                          className="shrink-0 ring-cyan-400/70"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="neon-next-name truncate text-2xl font-black uppercase tracking-wide xl:text-3xl">
                            {pendingItems[0].requested_by ||
                              t.host.guestFallback}
                          </p>
                          <p className="mt-0.5 line-clamp-1 text-base font-semibold text-cyan-100/95">
                            {pendingItems[0].title}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="shrink-0 rounded-2xl border border-dashed border-white/15 bg-canvas/55 p-4 text-center">
                      <p className="text-sm font-extrabold uppercase tracking-widest text-ink-muted">
                        {t.host.nextUpEmptyLabel}
                      </p>
                      <p className="mt-1 text-lg font-bold text-ink-secondary">
                        {t.host.nextUpEmptyPrompt}
                      </p>
                    </div>
                  )}

                  {/* Siguientes en la cola con letra grande y limpia */}
                  {tvUpcomingItems.length > 0 && (
                    <ol className="space-y-2">
                      {tvUpcomingItems.map((item, idx) => {
                        const singerName =
                          item.requested_by || t.host.guestFallback;
                        return (
                          <li
                            key={item.id}
                            className="flex items-center gap-3 rounded-xl border border-white/10 bg-canvas/75 px-3 py-2.5"
                          >
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-elevated font-mono text-base font-black text-stage">
                              {idx + 2}
                            </span>
                            <GuestAvatar
                              avatarId={item.avatar_id}
                              name={singerName}
                              size="sm"
                              className="shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-base font-extrabold leading-tight text-ink xl:text-lg">
                                {singerName}
                              </p>
                              <p className="truncate text-sm font-medium text-ink-secondary xl:text-base">
                                {item.title}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  )}

                  {tvExtraCount > 0 && (
                    <p className="shrink-0 rounded-xl bg-elevated/80 px-3 py-2 text-center text-sm font-bold text-ink-secondary">
                      {formatMessage(t.host.tvModeMoreInQueue, {
                        count: tvExtraCount,
                      })}
                    </p>
                  )}
                </div>
              </div>

              {/* Esquina inferior derecha: QR súper visible + Código de sesión en letras enormes */}
              <div
                data-tv-qr-corner="true"
                className="shrink-0 rounded-2xl border-2 border-stage/45 bg-surface p-3.5 shadow-2xl xl:p-4"
              >
                <div className="flex items-center gap-4">
                  <div className="h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-white p-1.5 shadow-md sm:h-32 sm:w-32 xl:h-36 xl:w-36">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrDataUrl}
                      alt={`${t.qrCard.altPrefix} ${name}`}
                      className="h-full w-full object-contain"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-sm font-extrabold uppercase tracking-wider text-ink xl:text-base">
                      <QrCode
                        className="h-4 w-4 shrink-0 text-stage"
                        aria-hidden="true"
                      />
                      <span className="truncate">{t.host.tvModeScanLabel}</span>
                    </p>

                    <p className="mt-2 text-xs font-bold uppercase tracking-[0.18em] text-ink-muted">
                      {t.host.tvModeCodeLabel}
                    </p>
                    <p
                      data-tv-session-code="true"
                      className="mt-0.5 font-mono text-3xl font-black uppercase leading-none tracking-[0.16em] text-stage xl:text-4xl"
                    >
                      {code}
                    </p>

                    <p className="mt-2 truncate font-mono text-xs font-semibold text-ink-secondary xl:text-sm">
                      {shortGuestUrl}
                    </p>
                  </div>
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>

      {/* Modal para que el anfitrión busque y agregue canciones desde /host/[code] */}
      {showSearchModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="host-search-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setShowSearchModal(false)}
        >
          <div
            className="surface-card relative flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowSearchModal(false)}
              aria-label={t.host.closeSearchAriaLabel}
              className="absolute right-4 top-4 rounded-lg p-2 text-ink-muted hover:bg-elevated hover:text-ink"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <h2
              id="host-search-modal-title"
              className="text-xl font-bold text-ink"
            >
              {t.host.searchModalTitle}
            </h2>

            <div className="mb-4 mt-3 flex items-center gap-3">
              <label
                htmlFor="host-requested-by"
                className="shrink-0 text-xs font-medium uppercase tracking-wider text-ink-secondary"
              >
                {t.host.whoIsSingingLabel}
              </label>
              <input
                id="host-requested-by"
                type="text"
                maxLength={30}
                value={hostRequestName}
                onChange={(e) => setHostRequestName(e.target.value)}
                placeholder={t.host.hostPlaceholder}
                className="w-full max-w-xs rounded-lg border border-white/10 bg-canvas px-3 py-1.5 text-sm text-ink focus:border-stage focus:outline-none"
              />
            </div>

            <div className="overflow-y-auto pr-1">
              <CatalogSearchWidget onAddSong={handleHostAddSong} compact />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function HostScreenClient(props: HostScreenClientProps) {
  const handleHostLanguageChange = useCallback(
    (nextLocale: Locale) => {
      void fetch(`/api/sessions/${props.code}/language`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: nextLocale }),
      }).catch(() => {
        // Mejor esfuerzo: no interrumpir la pantalla del anfitrión
      });
    },
    [props.code]
  );

  return (
    <I18nProvider
      sessionDefaultLocale={props.initialLanguage}
      onLocaleChange={handleHostLanguageChange}
    >
      <HostScreenInner
        sessionId={props.sessionId}
        code={props.code}
        name={props.name}
        initialIsActive={props.initialIsActive}
        expiresAt={props.expiresAt}
        initialQueue={props.initialQueue}
        publicUrl={props.publicUrl}
        qrDataUrl={props.qrDataUrl}
        hostDisplayName={props.hostDisplayName}
        isAuthenticatedHost={props.isAuthenticatedHost}
      />
    </I18nProvider>
  );
}
