import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser, isAdminRole } from "@/lib/auth/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { buildSessionPublicUrl } from "@/lib/sessions";
import {
  isSessionEffectivelyActive,
  runLazyExpiredSessionCleanup,
} from "@/lib/sessionLifecycle";
import {
  getPublicSystemOwnerId,
  getSchemaCapabilities,
  getSessionSelectFields,
  normalizeSessionRow,
} from "@/lib/dbCompat";
import type { Playlist, PlaylistItem, Session } from "@/lib/database.types";
import { AppHeader } from "@/components/AppHeader";
import type { SavedPlaylist } from "@/components/PlaylistsSection";
import { DashboardClient, type DashboardSession } from "./DashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Panel del anfitrión para gestionar sesiones de karaoke.",
};

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const supabase = getSupabaseServerClient();
  const [caps, publicSystemOwnerId] = await Promise.all([
    getSchemaCapabilities(supabase),
    getPublicSystemOwnerId(supabase),
    runLazyExpiredSessionCleanup(supabase),
  ]);

  const isAdmin = isAdminRole(user.role);

  let sessionsQuery = supabase
    .from("sessions")
    .select(getSessionSelectFields(caps));

  if (!isAdmin) {
    sessionsQuery = sessionsQuery.eq("owner_id", user.id);
  }

  const [{ data: sessionsData }, { data: playlistsData }] = await Promise.all([
    sessionsQuery
      .order("is_active", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("playlists")
      .select("id, owner_id, name, created_at")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const rawSessions = (
    (sessionsData ?? []) as unknown as Array<
      Omit<Session, "language"> & { language?: string | null }
    >
  ).map((row) => normalizeSessionRow(row));
  const sessionIds = rawSessions.map((s) => s.id);
  const rawPlaylists = (playlistsData ?? []) as Playlist[];
  const playlistIds = rawPlaylists.map((p) => p.id);

  const [queueRes, playlistItemsRes] = await Promise.all([
    sessionIds.length > 0
      ? supabase
          .from("queue_items")
          .select("session_id")
          .in("session_id", sessionIds)
          .in("status", ["pending", "playing"])
      : Promise.resolve({ data: [] }),
    playlistIds.length > 0
      ? supabase
          .from("playlist_items")
          .select(
            "id, playlist_id, song_id, youtube_video_id, title, artist, position, created_at"
          )
          .in("playlist_id", playlistIds)
          .order("position", { ascending: true })
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] }),
  ]);

  const queueCounts = new Map<string, number>();
  for (const row of queueRes.data ?? []) {
    const sid = (row as { session_id: string }).session_id;
    queueCounts.set(sid, (queueCounts.get(sid) ?? 0) + 1);
  }

  const itemsByPlaylist = new Map<string, PlaylistItem[]>();
  for (const row of (playlistItemsRes.data ?? []) as PlaylistItem[]) {
    const list = itemsByPlaylist.get(row.playlist_id) ?? [];
    list.push(row);
    itemsByPlaylist.set(row.playlist_id, list);
  }

  const initialSessions: DashboardSession[] = rawSessions.map((session) => {
    const isPublic =
      !session.owner_id ||
      Boolean(publicSystemOwnerId && session.owner_id === publicSystemOwnerId);
    return {
      ...session,
      owner_id: isPublic ? null : session.owner_id,
      geo_country: isAdmin ? session.geo_country ?? null : null,
      geo_region: isAdmin ? session.geo_region ?? null : null,
      geo_city: isAdmin ? session.geo_city ?? null : null,
      device_label: isAdmin ? session.device_label ?? null : null,
      is_active: isSessionEffectivelyActive(session),
      publicUrl: buildSessionPublicUrl(session.code, session.language),
      activeQueueCount: queueCounts.get(session.id) ?? 0,
    };
  });

  const initialPlaylists: SavedPlaylist[] = rawPlaylists.map((playlist) => ({
    ...playlist,
    items: itemsByPlaylist.get(playlist.id) ?? [],
  }));

  return (
    <div className="min-h-dvh bg-canvas">
      <AppHeader user={user} />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <DashboardClient
          initialSessions={initialSessions}
          initialPlaylists={initialPlaylists}
          isAdmin={isAdmin}
          userDisplayName={user.display_name || user.username}
        />
      </main>
    </div>
  );
}
