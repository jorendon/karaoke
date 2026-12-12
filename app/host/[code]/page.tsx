import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { authorizeSessionHost } from "@/lib/auth/hostCookie";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { generateSessionQrDataUrl } from "@/lib/sessions";
import {
  getSessionExpiresAtIso,
  runLazyExpiredSessionCleanup,
  syncSessionExpiry,
} from "@/lib/sessionLifecycle";
import {
  getQueueSelectFields,
  getSchemaCapabilities,
  getSessionSelectFields,
  normalizeSessionRow,
} from "@/lib/dbCompat";
import { normalizeQueueItem } from "@/lib/requesterCodec";
import type { QueueItem, Session } from "@/lib/database.types";
import { HostScreenClient } from "./HostScreenClient";
import { HostUnauthorizedClient } from "./HostUnauthorizedClient";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ code: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { code } = await params;
  return {
    title: `Host · ${code}`,
    description: "Karaoke player and live song queue for the host screen.",
  };
}

export default async function HostSessionPage({ params }: PageProps) {
  const { code } = await params;
  const cleanCode = code.trim().toLowerCase();

  const supabase = getSupabaseServerClient();
  const [caps] = await Promise.all([
    getSchemaCapabilities(supabase),
    runLazyExpiredSessionCleanup(supabase),
  ]);

  const { data } = await supabase
    .from("sessions")
    .select(getSessionSelectFields(caps))
    .eq("code", cleanCode)
    .maybeSingle();

  if (!data) {
    notFound();
  }

  const session = normalizeSessionRow(
    data as unknown as Omit<Session, "language"> & {
      language?: string | null;
    }
  );
  const sessionLanguage = session.language;

  const auth = await authorizeSessionHost({
    code: session.code,
    owner_id: session.owner_id,
  });

  if (!auth.authorized) {
    return (
      <HostUnauthorizedClient
        code={session.code}
        sessionLanguage={sessionLanguage}
      />
    );
  }

  const expired = await syncSessionExpiry(supabase, session);
  const effectiveIsActive = session.is_active && !expired;
  const expiresAt = getSessionExpiresAtIso(session.created_at);

  const [{ publicUrl, qrDataUrl }, { data: queueData }] = await Promise.all([
    generateSessionQrDataUrl(session.code, sessionLanguage),
    supabase
      .from("queue_items")
      .select(getQueueSelectFields(caps))
      .eq("session_id", session.id)
      .order("position", { ascending: true })
      .order("created_at", { ascending: true }),
  ]);

  const normalizedQueue = (
    (queueData ?? []) as unknown as Array<
      Omit<QueueItem, "avatar_id"> & { avatar_id?: string | null }
    >
  ).map((row) => normalizeQueueItem(row));

  return (
    <HostScreenClient
      sessionId={session.id}
      code={session.code}
      name={session.name}
      initialIsActive={effectiveIsActive}
      expiresAt={expiresAt}
      initialLanguage={sessionLanguage}
      initialQueue={normalizedQueue}
      publicUrl={publicUrl}
      qrDataUrl={qrDataUrl}
      hostDisplayName={auth.user?.display_name || auth.user?.username || ""}
      isAuthenticatedHost={Boolean(auth.user)}
    />
  );
}
