import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { authorizeSessionHost } from "@/lib/auth/hostCookie";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { generateSessionQrDataUrl } from "@/lib/sessions";
import { syncSessionExpiry } from "@/lib/sessionLifecycle";
import {
  getQueueSelectFields,
  getSchemaCapabilities,
  getSessionSelectFields,
  normalizeSessionRow,
} from "@/lib/dbCompat";
import { normalizeQueueItem } from "@/lib/requesterCodec";
import type { QueueItem, Session } from "@/lib/database.types";
import { HostRemoteClient } from "./HostRemoteClient";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ code: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { code } = await params;
  return {
    title: `Control remoto · ${code}`,
    description: "Controla la TV de karaoke desde tu celular.",
  };
}

export default async function HostRemotePage({ params }: PageProps) {
  const { code } = await params;
  const cleanCode = code.trim().toLowerCase();

  const supabase = getSupabaseServerClient();
  const caps = await getSchemaCapabilities(supabase);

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

  const auth = await authorizeSessionHost({
    code: session.code,
    owner_id: session.owner_id,
  });

  if (!auth.authorized) {
    redirect(`/s/${session.code}`);
  }

  const expired = await syncSessionExpiry(supabase, session);
  const effectiveIsActive = session.is_active && !expired;

  const [{ publicUrl, qrDataUrl }, { data: queueData }] = await Promise.all([
    generateSessionQrDataUrl(session.code, session.language),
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
    <HostRemoteClient
      sessionId={session.id}
      code={session.code}
      name={session.name}
      initialIsActive={effectiveIsActive}
      initialQueue={normalizedQueue}
      publicUrl={publicUrl}
      qrDataUrl={qrDataUrl}
      hostDisplayName={auth.user?.display_name || auth.user?.username || "Host"}
    />
  );
}
