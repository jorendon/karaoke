"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Disc3,
  Loader2,
  MapPin,
  MonitorSmartphone,
  PartyPopper,
  Plus,
  PowerOff,
  QrCode,
  Radio,
  Smartphone,
  Tv,
  Users,
  X,
} from "lucide-react";
import type { Session } from "@/lib/database.types";
import { I18nProvider, useI18n } from "@/lib/i18n/I18nProvider";
import { formatMessage } from "@/lib/i18n/dictionary";
import { LanguageToggle } from "@/components/LanguageToggle";
import {
  formatRelativeTime,
  formatSessionLocation,
} from "@/lib/sessionGeo";
import { SessionQrCard } from "@/components/SessionQrCard";
import { ShareSessionButton } from "@/components/ShareSessionButton";
import { PartyBurst } from "@/components/PartyBurst";
import {
  PlaylistsSection,
  type SavedPlaylist,
} from "@/components/PlaylistsSection";

export interface DashboardSession extends Session {
  publicUrl: string;
  activeQueueCount: number;
}

interface DashboardClientProps {
  initialSessions: DashboardSession[];
  initialPlaylists: SavedPlaylist[];
  isAdmin?: boolean;
  userDisplayName?: string;
}

interface QrModalState {
  code: string;
  name: string;
  publicUrl: string;
  qrDataUrl: string;
}

function DashboardContent({
  initialSessions,
  initialPlaylists,
  isAdmin = false,
  userDisplayName = "",
}: DashboardClientProps) {
  const router = useRouter();
  const { locale, t } = useI18n();
  const d = t.dashboard;

  const [sessions, setSessions] = useState<DashboardSession[]>(initialSessions);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [confirmCloseCode, setConfirmCloseCode] = useState<string | null>(null);
  const [closingCode, setClosingCode] = useState<string | null>(null);
  const [cardErrors, setCardErrors] = useState<Record<string, string>>({});
  const [loadingQrCode, setLoadingQrCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [qrModal, setQrModal] = useState<QrModalState | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  // Actualizar tiempos relativos ("hace 5 min" / "5 min ago") periódicamente
  useEffect(() => {
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);
    return () => clearInterval(interval);
  }, []);

  const activeSessions = sessions.filter((s) => s.is_active);
  const closedSessions = sessions.filter((s) => !s.is_active);
  const dateLocale = locale === "en" ? "en-US" : "es-ES";

  function formatExactDate(iso: string): string {
    return new Date(iso).toLocaleDateString(dateLocale, {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  async function handleCreateSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setFeedback({
        type: "error",
        text: d.nameRequiredError,
      });
      return;
    }

    setCreating(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed, language: locale }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        session?: DashboardSession;
        publicUrl?: string;
        qrDataUrl?: string;
        error?: string;
      };

      if (!response.ok || !data.session) {
        setFeedback({
          type: "error",
          text: data.error || d.createErrorFallback,
        });
        return;
      }

      setSessions((prev) => [data.session!, ...prev]);
      setNewName("");
      setBurstKey((prev) => prev + 1);
      setFeedback({
        type: "success",
        text: formatMessage(d.createdSuccess, {
          name: data.session.name,
          code: data.session.code,
        }),
      });

      if (data.qrDataUrl && data.publicUrl) {
        setQrModal({
          code: data.session.code,
          name: data.session.name,
          publicUrl: data.publicUrl,
          qrDataUrl: data.qrDataUrl,
        });
      }
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: d.createConnectionError,
      });
    } finally {
      setCreating(false);
    }
  }

  async function handleOpenQr(session: DashboardSession) {
    setLoadingQrCode(session.code);
    setFeedback(null);
    try {
      const response = await fetch(
        `/api/sessions/${encodeURIComponent(session.code)}/qr?lang=${locale}`,
        {
          cache: "no-store",
          credentials: "include",
        }
      );
      const data = (await response.json().catch(() => ({}))) as {
        publicUrl?: string;
        qrDataUrl?: string;
        error?: string;
      };

      if (!response.ok || !data.qrDataUrl || !data.publicUrl) {
        setFeedback({
          type: "error",
          text: data.error || d.qrErrorFallback,
        });
        return;
      }

      setQrModal({
        code: session.code,
        name: session.name,
        publicUrl: data.publicUrl,
        qrDataUrl: data.qrDataUrl,
      });
    } catch {
      setFeedback({
        type: "error",
        text: d.qrConnectionError,
      });
    } finally {
      setLoadingQrCode(null);
    }
  }

  async function executeCloseSession(session: DashboardSession) {
    setClosingCode(session.code);
    setConfirmCloseCode(null);
    setFeedback(null);
    setCardErrors((prev) => {
      const next = { ...prev };
      delete next[session.code];
      return next;
    });

    try {
      const response = await fetch(
        `/api/sessions/${encodeURIComponent(session.code)}/close?lang=${locale}`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId: session.id }),
        }
      );
      const data = (await response.json().catch(() => ({}))) as {
        session?: Session;
        error?: string;
      };

      if (!response.ok || !data.session) {
        const errMsg = data.error || d.closeErrorFallback;
        setCardErrors((prev) => ({ ...prev, [session.code]: errMsg }));
        setFeedback({
          type: "error",
          text: errMsg,
        });
        return;
      }

      setSessions((prev) =>
        prev.map((item) =>
          item.id === session.id
            ? {
                ...item,
                is_active: false,
                closed_at: data.session!.closed_at ?? new Date().toISOString(),
              }
            : item
        )
      );
      setFeedback({
        type: "success",
        text: formatMessage(d.closedSuccess, { name: session.name }),
      });
      router.refresh();
    } catch {
      setCardErrors((prev) => ({
        ...prev,
        [session.code]: d.closeConnectionError,
      }));
      setFeedback({
        type: "error",
        text: d.closeConnectionError,
      });
    } finally {
      setClosingCode(null);
    }
  }

  async function handleCopyUrl(session: DashboardSession) {
    try {
      await navigator.clipboard.writeText(session.publicUrl);
      setCopiedCode(session.code);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      setFeedback({
        type: "error",
        text: d.copyError,
      });
    }
  }

  function renderAdminOriginLine(session: DashboardSession) {
    if (!isAdmin) return null;

    const location = formatSessionLocation({
      geo_city: session.geo_city,
      geo_region: session.geo_region,
      geo_country: session.geo_country,
    });
    const device = session.device_label?.trim() || null;
    const relative = formatRelativeTime(session.created_at, locale, nowMs);

    return (
      <div
        className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-white/8 bg-canvas/60 px-2.5 py-1.5 text-xs text-ink-secondary"
        title={formatMessage(d.createdOn, {
          date: formatExactDate(session.created_at),
        })}
      >
        <span className="inline-flex items-center gap-1 text-ink">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-stage" aria-hidden="true" />
          <span>{location ?? d.unknownLocation}</span>
        </span>
        <span aria-hidden="true" className="text-ink-muted">
          ·
        </span>
        <span className="inline-flex items-center gap-1">
          <MonitorSmartphone
            className="h-3.5 w-3.5 shrink-0 text-ink-muted"
            aria-hidden="true"
          />
          <span>{device ?? d.unknownDevice}</span>
        </span>
        {relative && (
          <>
            <span aria-hidden="true" className="text-ink-muted">
              ·
            </span>
            <span className="inline-flex items-center gap-1 text-ink-muted">
              <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{relative}</span>
            </span>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {formatMessage(d.greeting, { name: userDisplayName })}
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            {isAdmin ? d.adminSubtitle : d.hostSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <LanguageToggle />
          {isAdmin && (
            <Link
              href="/admin/users"
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-white/20 hover:bg-elevated"
            >
              <Users className="h-4 w-4 text-stage" aria-hidden="true" />
              {d.manageUsersButton}
            </Link>
          )}
        </div>
      </div>

      <PartyBurst triggerKey={burstKey} />
      {feedback && (
        <div
          role="status"
          className={`animate-toast-in flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "error"
              ? "border-live/30 bg-live/10 text-live"
              : "border-ok/30 bg-ok/10 text-ok"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Crear nueva sesión */}
      <section
        aria-labelledby="new-session-heading"
        className="surface-card rounded-2xl p-6 sm:p-7"
      >
        <div className="flex items-center gap-2.5">
          <PartyPopper className="h-5 w-5 text-stage" aria-hidden="true" />
          <h2 id="new-session-heading" className="text-lg font-semibold text-ink">
            {d.newSessionTitle}
          </h2>
        </div>
        <p className="mt-1 text-sm text-ink-secondary">
          {d.newSessionSubtitle}
        </p>

        <form
          onSubmit={handleCreateSession}
          className="mt-5 flex flex-col gap-3 sm:flex-row"
        >
          <label htmlFor="session-name-input" className="sr-only">
            {d.sessionNameLabel}
          </label>
          <input
            id="session-name-input"
            type="text"
            maxLength={80}
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={d.sessionNamePlaceholder}
            className="flex-1 rounded-xl border border-white/10 bg-canvas px-4 py-3 text-base text-ink placeholder:text-ink-muted focus:border-stage focus:outline-none focus:ring-2 focus:ring-stage/30"
          />
          <button
            type="submit"
            disabled={creating}
            className="btn-party inline-flex items-center justify-center gap-2 rounded-xl bg-stage px-6 py-3 text-sm font-semibold text-canvas hover:bg-stage-hover disabled:opacity-60"
          >
            {creating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                {d.creatingButton}
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                {d.createButton}
              </>
            )}
          </button>
        </form>
      </section>

      {/* Sesiones activas */}
      <section aria-labelledby="active-sessions-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2
            id="active-sessions-heading"
            className="flex items-center gap-2 text-lg font-semibold text-ink"
          >
            <Radio className="h-4 w-4 animate-pulse text-ok" aria-hidden="true" />
            {formatMessage(d.activeHeading, { count: activeSessions.length })}
          </h2>
        </div>

        {activeSessions.length === 0 ? (
          <div className="surface-card rounded-2xl p-10 text-center">
            <p className="text-base font-medium text-ink">
              {d.noActiveTitle}
            </p>
            <p className="mt-1 text-sm text-ink-secondary">
              {d.noActiveBefore}{" "}
              <strong className="text-ink">{d.createButton}</strong>{" "}
              {d.noActiveAfter}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {activeSessions.map((session) => {
              const isConfirming = confirmCloseCode === session.code;
              const isClosing = closingCode === session.code;
              const cardError = cardErrors[session.code];

              return (
                <article
                  key={session.id}
                  className="surface-card animate-queue-in flex flex-col justify-between rounded-2xl p-6"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-ok/15 px-2.5 py-0.5 text-xs font-medium text-ok">
                            <Disc3
                              className="animate-spin-slow h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            {d.activeBadge}
                          </span>
                          {isAdmin && !session.owner_id && (
                            <span className="rounded-md bg-stage/15 px-2 py-0.5 text-[11px] font-semibold text-stage">
                              {d.publicBadge}
                            </span>
                          )}
                          <span className="rounded-md bg-elevated px-2 py-0.5 font-mono text-[11px] uppercase text-ink-secondary">
                            {session.language || "es"}
                          </span>
                        </div>
                        <h3 className="mt-2 text-xl font-bold tracking-tight text-ink">
                          {session.name}
                        </h3>
                      </div>
                      <span className="rounded-lg border border-white/10 bg-canvas px-2.5 py-1 font-mono text-xs text-ink-secondary">
                        {session.code}
                      </span>
                    </div>

                    {renderAdminOriginLine(session)}

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                      <span>
                        {formatMessage(d.createdOn, {
                          date: formatExactDate(session.created_at),
                        })}
                      </span>
                      <span>
                        {session.activeQueueCount}{" "}
                        {session.activeQueueCount === 1
                          ? d.songInQueueSingular
                          : d.songInQueuePlural}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-canvas/75 px-3 py-2 text-xs">
                      <span className="truncate font-mono text-ink-secondary">
                        {session.publicUrl.replace(/^https?:\/\//, "")}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyUrl(session)}
                        className="btn-party inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-stage hover:bg-elevated"
                      >
                        {copiedCode === session.code ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-ok" aria-hidden="true" />
                            {d.copied}
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            {d.copy}
                          </>
                        )}
                      </button>
                    </div>

                    {cardError && (
                      <div
                        role="alert"
                        className="mt-3 flex items-center gap-2 rounded-lg border border-live/30 bg-live/10 px-3 py-2 text-xs text-live"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{cardError}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 border-t border-white/10 pt-4">
                    {isConfirming ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-live/30 bg-live/10 px-3 py-2.5">
                        <span className="text-xs font-semibold text-live">
                          {d.confirmClosePrompt}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmCloseCode(null)}
                            disabled={isClosing}
                            className="rounded-lg border border-white/15 bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-elevated disabled:opacity-50"
                          >
                            {d.cancelButton}
                          </button>
                          <button
                            type="button"
                            onClick={() => void executeCloseSession(session)}
                            disabled={isClosing}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-live px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                          >
                            {isClosing ? (
                              <>
                                <Loader2
                                  className="h-3.5 w-3.5 animate-spin"
                                  aria-hidden="true"
                                />
                                {d.closingButton}
                              </>
                            ) : (
                              <>
                                <PowerOff className="h-3.5 w-3.5" aria-hidden="true" />
                                {d.confirmCloseButton}
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/host/${session.code}`}
                          className="btn-party inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-stage px-4 py-2.5 text-sm font-semibold text-canvas hover:bg-stage-hover"
                        >
                          <Tv className="h-4 w-4" aria-hidden="true" />
                          {d.tvScreen}
                        </Link>

                        <Link
                          href={`/remote/${session.code}`}
                          title={d.remoteControlTitle}
                          className="btn-party inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-surface px-3.5 py-2.5 text-sm font-medium text-ink hover:border-white/20 hover:bg-elevated"
                        >
                          <Smartphone
                            className="h-4 w-4 text-stage"
                            aria-hidden="true"
                          />
                          {d.remoteControl}
                        </Link>

                        <ShareSessionButton
                          code={session.code}
                          name={session.name}
                          publicUrl={session.publicUrl}
                          variant="compact"
                        />

                        <button
                          type="button"
                          onClick={() => handleOpenQr(session)}
                          disabled={loadingQrCode === session.code}
                          className="btn-party inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-surface px-3.5 py-2.5 text-sm font-medium text-ink hover:border-white/20 hover:bg-elevated disabled:opacity-50"
                        >
                          {loadingQrCode === session.code ? (
                            <Loader2
                              className="h-4 w-4 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <QrCode className="h-4 w-4 text-stage" aria-hidden="true" />
                          )}
                          {d.qrButton}
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmCloseCode(session.code)}
                          disabled={isClosing}
                          className="btn-party inline-flex items-center gap-1.5 rounded-xl border border-live/25 bg-live/10 px-3.5 py-2.5 text-sm font-medium text-live hover:bg-live/20 disabled:opacity-50"
                        >
                          {isClosing ? (
                            <Loader2
                              className="h-4 w-4 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <PowerOff className="h-4 w-4" aria-hidden="true" />
                          )}
                          {d.closeButton}
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Playlists guardadas */}
      <PlaylistsSection
        initialPlaylists={initialPlaylists}
        activeSessions={activeSessions.map((s) => ({
          code: s.code,
          name: s.name,
        }))}
        onQueueLoaded={(sessionCode, addedCount) => {
          setSessions((prev) =>
            prev.map((item) =>
              item.code === sessionCode
                ? {
                    ...item,
                    activeQueueCount: item.activeQueueCount + addedCount,
                  }
                : item
            )
          );
        }}
      />

      {/* Historial de sesiones cerradas */}
      {closedSessions.length > 0 && (
        <section aria-labelledby="closed-sessions-heading" className="space-y-3">
          <h2
            id="closed-sessions-heading"
            className="text-base font-semibold text-ink-secondary"
          >
            {formatMessage(d.closedHeading, { count: closedSessions.length })}
          </h2>

          <div className="surface-card divide-y divide-white/5 overflow-hidden rounded-2xl">
            {closedSessions.map((session) => {
              const location = isAdmin
                ? formatSessionLocation({
                    geo_city: session.geo_city,
                    geo_region: session.geo_region,
                    geo_country: session.geo_country,
                  })
                : null;
              const device = isAdmin ? session.device_label?.trim() || null : null;
              const relative = formatRelativeTime(
                session.created_at,
                locale,
                nowMs
              );

              return (
                <div
                  key={session.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm"
                >
                  <div>
                    <p className="font-medium text-ink-secondary">
                      {session.name}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {d.codePrefix}{" "}
                      <span className="font-mono text-ink-secondary">
                        {session.code}
                      </span>
                      {session.closed_at && (
                        <>
                          {" · "}
                          {formatMessage(d.closedOn, {
                            date: formatExactDate(session.closed_at),
                          })}
                        </>
                      )}
                    </p>
                    {isAdmin && (location || device || relative) && (
                      <p className="mt-1 text-xs text-ink-muted">
                        {[
                          location ?? d.unknownLocation,
                          device ?? d.unknownDevice,
                          relative,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                  </div>

                  <span className="rounded-md bg-elevated px-2.5 py-1 text-xs font-medium text-ink-muted">
                    {d.closedBadge}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Modal de QR */}
      {qrModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setQrModal(null)}
        >
          <div
            className="surface-card relative w-full max-w-md rounded-2xl p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setQrModal(null)}
              aria-label={d.closeModalAria}
              className="absolute right-4 top-4 rounded-lg p-2 text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="mb-5 text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-stage">
                {d.codePrefix} {qrModal.code}
              </p>
              <h3
                id="qr-modal-title"
                className="mt-1 text-xl font-bold text-ink"
              >
                {qrModal.name}
              </h3>
            </div>

            <SessionQrCard
              code={qrModal.code}
              name={qrModal.name}
              initialPublicUrl={qrModal.publicUrl}
              initialQrDataUrl={qrModal.qrDataUrl}
            />

            <div className="mt-6 flex justify-center">
              <Link
                href={`/host/${qrModal.code}`}
                className="inline-flex items-center gap-2 rounded-xl bg-stage px-5 py-2.5 text-sm font-semibold text-canvas transition-colors hover:bg-stage-hover"
              >
                <Tv className="h-4 w-4" aria-hidden="true" />
                {d.goToHostScreen}
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function DashboardClient(props: DashboardClientProps) {
  return (
    <I18nProvider>
      <DashboardContent {...props} />
    </I18nProvider>
  );
}
