"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Share2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { formatMessage } from "@/lib/i18n/dictionary";

export type ShareButtonVariant = "primary" | "secondary" | "tv" | "compact";

interface ShareSessionButtonProps {
  code: string;
  name: string;
  publicUrl: string;
  variant?: ShareButtonVariant;
  className?: string;
  onResult?: (status: "shared" | "copied" | "error", message: string) => void;
}

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Continuar al fallback clásico
    }
  }

  if (typeof document === "undefined") return false;
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function ShareSessionButton({
  code,
  name,
  publicUrl,
  variant = "secondary",
  className = "",
  onResult,
}: ShareSessionButtonProps) {
  const { t } = useI18n();
  const [feedback, setFeedback] = useState<"idle" | "shared" | "copied" | "error">("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function scheduleReset() {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setFeedback("idle"), 2600);
  }

  function resolveShareUrl(): string {
    if (/^https?:\/\//i.test(publicUrl)) {
      return publicUrl;
    }
    if (typeof window !== "undefined") {
      try {
        return new URL(publicUrl, window.location.origin).toString();
      } catch {
        return publicUrl;
      }
    }
    return publicUrl;
  }

  async function handleShare() {
    const url = resolveShareUrl();
    const title = formatMessage(t.share.shareTitle, { name });
    const text = formatMessage(t.share.shareText, {
      code: code.toUpperCase(),
      name,
    });

    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({ title, text, url });
        setFeedback("shared");
        onResult?.("shared", t.share.sharedFeedback);
        scheduleReset();
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
        // Si Web Share falla o no está permitido en este navegador, usar fallback al portapapeles
      }
    }

    const copied = await copyTextWithFallback(url);
    if (copied) {
      setFeedback("copied");
      onResult?.("copied", t.share.copiedFeedback);
    } else {
      setFeedback("error");
      onResult?.("error", t.share.errorFeedback);
    }
    scheduleReset();
  }

  const isSuccess = feedback === "shared" || feedback === "copied";
  const label =
    feedback === "shared"
      ? t.share.sharedFeedback
      : feedback === "copied"
        ? t.share.copiedFeedback
        : feedback === "error"
          ? t.share.errorFeedback
          : variant === "compact"
            ? t.share.shortLabel
            : t.share.buttonLabel;

  const variantClasses: Record<ShareButtonVariant, string> = {
    primary: isSuccess
      ? "btn-party inline-flex items-center justify-center gap-1.5 rounded-xl border border-ok/40 bg-ok/15 px-3.5 py-2 text-xs font-bold text-ok"
      : "btn-party inline-flex items-center justify-center gap-1.5 rounded-xl border border-stage/40 bg-stage/15 px-3.5 py-2 text-xs font-bold text-stage hover:bg-stage/25",
    secondary: isSuccess
      ? "btn-party inline-flex items-center justify-center gap-1.5 rounded-lg border border-ok/40 bg-ok/15 px-3 py-2 text-xs font-semibold text-ok"
      : "btn-party inline-flex items-center justify-center gap-1.5 rounded-lg border border-stage/35 bg-stage/15 px-3 py-2 text-xs font-semibold text-stage hover:bg-stage/25",
    compact: isSuccess
      ? "btn-party inline-flex items-center justify-center gap-1.5 rounded-xl border border-ok/40 bg-ok/15 px-3.5 py-2.5 text-sm font-medium text-ok"
      : "btn-party inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-surface px-3.5 py-2.5 text-sm font-medium text-ink hover:border-white/20 hover:bg-elevated",
    tv: isSuccess
      ? "tv-focusable btn-party inline-flex min-h-[60px] items-center justify-center gap-3 rounded-2xl border-2 border-ok/60 bg-ok/20 px-6 py-3.5 text-lg font-extrabold text-ok"
      : "tv-focusable btn-party inline-flex min-h-[60px] items-center justify-center gap-3 rounded-2xl border-2 border-white/20 bg-elevated px-6 py-3.5 text-lg font-extrabold text-ink hover:border-stage/60 hover:bg-hover",
  };

  const iconSize = variant === "tv" ? "h-6 w-6" : variant === "compact" ? "h-4 w-4" : "h-3.5 w-3.5";

  return (
    <button
      type="button"
      onClick={() => void handleShare()}
      aria-label={t.share.ariaLabel}
      data-share-session-button="true"
      className={`${variantClasses[variant]} ${className}`.trim()}
    >
      {isSuccess ? (
        <Check className={`${iconSize} shrink-0 text-ok`} aria-hidden="true" />
      ) : (
        <Share2
          className={`${iconSize} shrink-0 ${variant === "compact" || variant === "tv" ? "text-stage" : ""}`}
          aria-hidden="true"
        />
      )}
      <span>{label}</span>
    </button>
  );
}
