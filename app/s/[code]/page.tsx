import type { Metadata } from "next";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getCatalogFilters } from "@/lib/catalog/search";
import {
  getSessionExpiresAtIso,
  syncSessionExpiry,
} from "@/lib/sessionLifecycle";
import type { AppLocale, QueueItem, Session, Song } from "@/lib/database.types";
import { GuestScreenClient } from "./GuestScreenClient";
import { GuestStatusClient } from "./GuestStatusClient";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ code: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { code } = await params;
  return {
    title: `Party ${code}`,
    description: "Request your karaoke song from your phone.",
  };
}

export default async function GuestSessionPage({ params }: PageProps) {
  const { code } = await params;
  const cleanCode = code.trim().toLowerCase();

  const supabase = getSupabaseServerClient();
  const { data } = await supabase
    .from("sessions")
    .select("id, code, name, is_active, language, created_at, closed_at")
    .eq("code", cleanCode)
    .maybeSingle();

  const session = data as Pick<
    Session,
    "id" | "code" | "name" | "is_active" | "language" | "created_at" | "closed_at"
  > | null;

  if (!session) {
    return <GuestStatusClient variant="not-found" code={cleanCode} />;
  }

  const sessionLanguage: AppLocale = session.language === "en" ? "en" : "es";
  const expired = await syncSessionExpiry(supabase, session);
  const effectiveIsActive = session.is_active && !expired;

  if (!effectiveIsActive) {
    return (
      <GuestStatusClient
        variant="ended"
        code={session.code}
        sessionName={session.name}
        sessionLanguage={sessionLanguage}
      />
    );
  }

  const expiresAt = getSessionExpiresAtIso(session.created_at);

  const [{ data: queueData }, { data: songsData }, filters] = await Promise.all(
    [
      supabase
        .from("queue_items")
        .select(
          "id, session_id, song_id, youtube_video_id, title, artist, requested_by, avatar_id, position, status, created_at"
        )
        .eq("session_id", session.id)
        .order("position", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("songs")
        .select(
          "id, youtube_video_id, title, artist, genre, channel_title, thumbnail_url, duration_seconds, is_embeddable, last_verified_at, created_at"
        )
        .eq("is_embeddable", true)
        .order("created_at", { ascending: false })
        .limit(30),
      getCatalogFilters(),
    ]
  );

  return (
    <GuestScreenClient
      sessionId={session.id}
      code={session.code}
      name={session.name}
      initialIsActive={effectiveIsActive}
      expiresAt={expiresAt}
      initialLanguage={sessionLanguage}
      initialQueue={(queueData ?? []) as QueueItem[]}
      initialSongs={(songsData ?? []) as Song[]}
      initialArtists={filters.artists}
      initialGenres={filters.genres}
    />
  );
}
