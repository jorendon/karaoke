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
import type { AppLocale, QueueItem, Session } from "@/lib/database.types";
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
  await runLazyExpiredSessionCleanup(supabase);

  const { data } = await supabase
    .from("sessions")
    .select(
      "id, code, name, owner_id, is_active, language, created_at, closed_at"
    )
    .eq("code", cleanCode)
    .maybeSingle();

  const session = data as Session | null;
  if (!session) {
    notFound();
  }

  const sessionLanguage: AppLocale = session.language === "en" ? "en" : "es";

  // Permitir al navegador creador (cookie firmada), al dueño autenticado o a un admin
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
    generateSessionQrDataUrl(session.code),
    supabase
      .from("queue_items")
      .select(
        "id, session_id, song_id, youtube_video_id, title, artist, requested_by, avatar_id, position, status, created_at"
      )
      .eq("session_id", session.id)
      .order("position", { ascending: true })
      .order("created_at", { ascending: true }),
  ]);

  return (
    <HostScreenClient
      sessionId={session.id}
      code={session.code}
      name={session.name}
      initialIsActive={effectiveIsActive}
      expiresAt={expiresAt}
      initialLanguage={sessionLanguage}
      initialQueue={(queueData ?? []) as QueueItem[]}
      publicUrl={publicUrl}
      qrDataUrl={qrDataUrl}
      hostDisplayName={auth.user?.display_name || auth.user?.username || ""}
      isAuthenticatedHost={Boolean(auth.user)}
    />
  );
}
