import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  UNPLAYABLE_VIDEO_MESSAGE,
  verifyYoutubeVideoForQueue,
} from "@/lib/youtube/verify";
import { computeFairInsertIndex } from "@/lib/queue/fairOrder";
import {
  MAX_GUESTS_PER_SESSION,
  MAX_QUEUE_ITEMS_PER_SESSION,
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
import {
  normalizeQueueItem,
  packRequesterWithAvatar,
  stripPackedAvatar,
} from "@/lib/requesterCodec";
import { getDefaultAvatarForName, isValidAvatarId } from "@/lib/avatars";
import { DICTIONARY, resolveRequestLocale } from "@/lib/i18n/dictionary";
import type { QueueItem, Session } from "@/lib/database.types";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ code: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  const locale = resolveRequestLocale(request);
  const { code } = await context.params;
  const cleanCode = code?.trim().toLowerCase();
  if (!cleanCode) {
    return NextResponse.json(
      {
        error:
          locale === "en" ? "Invalid session code." : "Código de sesión inválido.",
      },
      { status: 400 }
    );
  }

  const supabase = getSupabaseServerClient();
  const caps = await getSchemaCapabilities(supabase);

  const { data: sessionData, error: sessionError } = await supabase
    .from("sessions")
    .select(getSessionSelectFields(caps))
    .eq("code", cleanCode)
    .maybeSingle();

  if (sessionError) {
    console.error("[GET /api/sessions/[code]/queue] Session query error:", sessionError);
    return NextResponse.json(
      {
        error:
          locale === "en"
            ? "Could not query session."
            : "No se pudo consultar la sesión.",
      },
      { status: 500 }
    );
  }

  if (!sessionData) {
    return NextResponse.json(
      { error: DICTIONARY[locale].apiErrors.sessionNotFound },
      { status: 404 }
    );
  }

  const typedSession = normalizeSessionRow(
    sessionData as unknown as Omit<Session, "language"> & {
      language?: string | null;
    }
  );
  const expired = await syncSessionExpiry(supabase, typedSession);
  const effectiveIsActive = typedSession.is_active && !expired;

  const { data: items, error: itemsError } = await supabase
    .from("queue_items")
    .select(getQueueSelectFields(caps))
    .eq("session_id", typedSession.id)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });

  if (itemsError) {
    console.error("[GET /api/sessions/[code]/queue] Queue query error:", itemsError);
    return NextResponse.json(
      {
        error:
          locale === "en"
            ? "Could not load queue."
            : "No se pudo cargar la cola.",
      },
      { status: 500 }
    );
  }

  const normalizedItems = (
    (items ?? []) as unknown as Array<
      Omit<QueueItem, "avatar_id"> & { avatar_id?: string | null }
    >
  ).map((row) => normalizeQueueItem(row));

  return NextResponse.json({
    session: {
      ...typedSession,
      is_active: effectiveIsActive,
      expired,
      expiresAt: getSessionExpiresAtIso(typedSession.created_at),
    },
    items: normalizedItems,
  });
}

export async function POST(request: Request, context: RouteContext) {
  const { code } = await context.params;
  const cleanCode = code?.trim().toLowerCase();
  const fallbackLocale = resolveRequestLocale(request);

  if (!cleanCode) {
    return NextResponse.json(
      {
        error:
          fallbackLocale === "en"
            ? "Invalid session code."
            : "Código de sesión inválido.",
      },
      { status: 400 }
    );
  }

  let body: {
    youtubeVideoId?: unknown;
    youtube_video_id?: unknown;
    title?: unknown;
    artist?: unknown;
    requestedBy?: unknown;
    requested_by?: unknown;
    avatarId?: unknown;
    avatar_id?: unknown;
    language?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error:
          fallbackLocale === "en" ? "Invalid request." : "Solicitud inválida.",
      },
      { status: 400 }
    );
  }

  const locale = resolveRequestLocale(request, body.language);

  const youtubeVideoId = (
    typeof body.youtubeVideoId === "string"
      ? body.youtubeVideoId
      : typeof body.youtube_video_id === "string"
        ? body.youtube_video_id
        : ""
  ).trim();

  if (!youtubeVideoId) {
    return NextResponse.json(
      {
        error:
          locale === "en"
            ? "Missing YouTube video ID."
            : "Falta el identificador del video de YouTube.",
      },
      { status: 400 }
    );
  }

  const rawRequestedBy =
    typeof body.requestedBy === "string"
      ? body.requestedBy
      : typeof body.requested_by === "string"
        ? body.requested_by
        : "";
  const requestedBy =
    stripPackedAvatar(rawRequestedBy).slice(0, 30) ||
    DICTIONARY[locale].guest.guestFallback;

  const rawAvatarId =
    typeof body.avatarId === "string"
      ? body.avatarId
      : typeof body.avatar_id === "string"
        ? body.avatar_id
        : null;
  const avatarId = isValidAvatarId(rawAvatarId)
    ? rawAvatarId
    : getDefaultAvatarForName(requestedBy).id;

  const rawTitle = typeof body.title === "string" ? body.title.trim() : "";
  const rawArtist =
    typeof body.artist === "string" ? body.artist.trim() || null : null;

  const supabase = getSupabaseServerClient();
  const [caps] = await Promise.all([
    getSchemaCapabilities(supabase),
    runLazyExpiredSessionCleanup(supabase),
  ]);

  // 1. Verificar que la sesión exista, esté activa y no haya expirado (12h)
  const { data: sessionData, error: sessionError } = await supabase
    .from("sessions")
    .select("id, code, name, is_active, created_at")
    .eq("code", cleanCode)
    .maybeSingle();

  if (sessionError) {
    console.error("[POST /api/sessions/[code]/queue] Session error:", sessionError);
    return NextResponse.json(
      {
        error:
          locale === "en"
            ? "Could not query session."
            : "No se pudo consultar la sesión.",
      },
      { status: 500 }
    );
  }

  const session = sessionData as Pick<
    Session,
    "id" | "code" | "name" | "is_active" | "created_at"
  > | null;

  if (!session) {
    return NextResponse.json(
      { error: DICTIONARY[locale].apiErrors.sessionNotFound },
      { status: 404 }
    );
  }

  const expired = await syncSessionExpiry(supabase, session);
  if (expired) {
    return NextResponse.json(
      { error: DICTIONARY[locale].apiErrors.sessionExpired },
      { status: 409 }
    );
  }

  if (!session.is_active) {
    return NextResponse.json(
      { error: DICTIONARY[locale].apiErrors.sessionEnded },
      { status: 409 }
    );
  }

  // 2. Leer cola actual ANTES de llamar a YouTube para aplicar límites sin gastar cuota
  const { data: existingQueueData, error: queueReadError } = await supabase
    .from("queue_items")
    .select("id, requested_by, position, status, created_at")
    .eq("session_id", session.id)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });

  if (queueReadError) {
    return NextResponse.json(
      {
        error:
          locale === "en"
            ? "Could not read current queue."
            : "No se pudo leer la cola actual.",
      },
      { status: 500 }
    );
  }

  const existingQueue = (
    (existingQueueData ?? []) as Array<
      Pick<QueueItem, "id" | "requested_by" | "position" | "status" | "created_at">
    >
  ).map((row) => ({
    ...row,
    requested_by: stripPackedAvatar(row.requested_by) || null,
  }));

  // Límite de 100 canciones por sesión
  if (existingQueue.length >= MAX_QUEUE_ITEMS_PER_SESSION) {
    return NextResponse.json(
      { error: DICTIONARY[locale].apiErrors.queueFull },
      { status: 409 }
    );
  }

  // Límite de 50 invitados distintos por sesión
  const uniqueGuests = new Set<string>();
  for (const row of existingQueue) {
    const normalized = (row.requested_by ?? "").trim().toLowerCase();
    if (normalized) uniqueGuests.add(normalized);
  }
  const normalizedRequester = requestedBy.trim().toLowerCase();
  if (
    !uniqueGuests.has(normalizedRequester) &&
    uniqueGuests.size >= MAX_GUESTS_PER_SESSION
  ) {
    return NextResponse.json(
      { error: DICTIONARY[locale].apiErrors.guestsFull },
      { status: 409 }
    );
  }

  // 3. Verificación obligatoria en servidor antes de entrar a la cola
  let verification;
  try {
    verification = await verifyYoutubeVideoForQueue(youtubeVideoId, {
      title: rawTitle,
      artist: rawArtist,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : locale === "en"
              ? "Error verifying video on YouTube."
              : "Error al verificar el video en YouTube.",
      },
      { status: 502 }
    );
  }

  if (!verification.valid) {
    return NextResponse.json(
      {
        error:
          locale === "en"
            ? "This video cannot be played inside the karaoke player. Please pick another one."
            : verification.reason || UNPLAYABLE_VIDEO_MESSAGE,
      },
      { status: 422 }
    );
  }

  const playingItem =
    existingQueue.find((row) => row.status === "playing") ?? null;
  const pendingItems = existingQueue.filter((row) => row.status === "pending");

  const maxNonPendingPos = existingQueue
    .filter((row) => row.status !== "pending")
    .reduce((max, row) => Math.max(max, row.position), 0);

  const maxOverallPos = existingQueue.reduce(
    (max, row) => Math.max(max, row.position),
    0
  );

  const insertIndex = computeFairInsertIndex(
    playingItem,
    pendingItems,
    requestedBy
  );

  const finalTitle = (
    rawTitle ||
    verification.song?.title ||
    `Video ${youtubeVideoId}`
  ).slice(0, 160);
  const finalArtist =
    (rawArtist ?? verification.song?.artist ?? null)?.slice(0, 100) ?? null;

  const insertPayload: Record<string, unknown> = caps.hasQueueAvatarColumn
    ? {
        session_id: session.id,
        song_id: verification.song?.id ?? null,
        youtube_video_id: youtubeVideoId,
        title: finalTitle,
        artist: finalArtist,
        requested_by: requestedBy,
        avatar_id: avatarId,
        position: maxOverallPos + 1,
        status: "pending",
      }
    : {
        session_id: session.id,
        song_id: verification.song?.id ?? null,
        youtube_video_id: youtubeVideoId,
        title: finalTitle,
        artist: finalArtist,
        requested_by: packRequesterWithAvatar(requestedBy, avatarId),
        position: maxOverallPos + 1,
        status: "pending",
      };

  const { data: inserted, error: insertError } = await supabase
    .from("queue_items")
    .insert(insertPayload)
    .select(getQueueSelectFields(caps))
    .single();

  if (insertError || !inserted) {
    console.error("[POST /api/sessions/[code]/queue] Insert error:", insertError);
    return NextResponse.json(
      {
        error:
          locale === "en"
            ? "Could not add song to the queue."
            : "No se pudo agregar la canción a la cola.",
      },
      { status: 500 }
    );
  }

  const insertedItem = normalizeQueueItem(
    inserted as unknown as Omit<QueueItem, "avatar_id"> & {
      avatar_id?: string | null;
    }
  );

  const orderedPendingIds = pendingItems.map((row) => row.id);
  orderedPendingIds.splice(insertIndex, 0, insertedItem.id);

  const basePosition = maxNonPendingPos + 1;
  let finalPosition = insertedItem.position;

  if (insertIndex < pendingItems.length) {
    const updates = orderedPendingIds.map((itemId, idx) => {
      const nextPos = basePosition + idx;
      if (itemId === insertedItem.id) {
        finalPosition = nextPos;
      }
      return supabase
        .from("queue_items")
        .update({ position: nextPos })
        .eq("id", itemId);
    });
    await Promise.all(updates);
  }

  return NextResponse.json(
    {
      item: {
        ...insertedItem,
        position: finalPosition,
      },
      queuePosition: insertIndex + 1,
    },
    { status: 201 }
  );
}
