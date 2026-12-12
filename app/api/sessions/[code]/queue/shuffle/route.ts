import { NextResponse } from "next/server";
import { authorizeSessionHost } from "@/lib/auth/hostCookie";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { computeFairShuffledOrder } from "@/lib/queue/fairOrder";
import { DICTIONARY, resolveRequestLocale } from "@/lib/i18n/dictionary";
import type { QueueItem } from "@/lib/database.types";

interface RouteContext {
  params: Promise<{ code: string }>;
}

/**
 * Mezcla aleatoriamente la cola pendiente por rondas justas de cantantes
 * (sin repetir a la misma persona seguida cuando haya otros esperando).
 */
export async function POST(request: Request, context: RouteContext) {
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
  const { data: session, error: sessionError } = await supabase
    .from("sessions")
    .select("id, code, owner_id")
    .eq("code", cleanCode)
    .maybeSingle();

  if (sessionError || !session) {
    return NextResponse.json(
      { error: DICTIONARY[locale].apiErrors.sessionNotFound },
      { status: 404 }
    );
  }

  const auth = await authorizeSessionHost({
    code: session.code,
    owner_id: session.owner_id,
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: DICTIONARY[locale].apiErrors.unauthorizedHost },
      { status: 403 }
    );
  }

  const { data: queueData, error: queueError } = await supabase
    .from("queue_items")
    .select("id, requested_by, position, status, created_at")
    .eq("session_id", session.id)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });

  if (queueError) {
    return NextResponse.json(
      {
        error:
          locale === "en"
            ? "Could not read queue."
            : "No se pudo leer la cola.",
      },
      { status: 500 }
    );
  }

  const items = (
    (queueData ?? []) as Array<
      Pick<QueueItem, "id" | "requested_by" | "position" | "status" | "created_at">
    >
  ).map((row) => ({
    ...row,
    requested_by: row.requested_by?.replace(/\u2063av-\d{2}$/, "").trim() || null,
  }));

  const playingItem = items.find((row) => row.status === "playing") ?? null;
  const pendingItems = items.filter((row) => row.status === "pending");

  if (pendingItems.length <= 1) {
    return NextResponse.json({ ok: true, shuffledCount: pendingItems.length });
  }

  const maxNonPendingPos = items
    .filter((row) => row.status !== "pending")
    .reduce((max, row) => Math.max(max, row.position), 0);

  const fairShuffled = computeFairShuffledOrder(playingItem, pendingItems);
  const basePosition = maxNonPendingPos + 1;

  await Promise.all(
    fairShuffled.map((item, idx) =>
      supabase
        .from("queue_items")
        .update({ position: basePosition + idx })
        .eq("id", item.id)
    )
  );

  return NextResponse.json({
    ok: true,
    shuffledCount: fairShuffled.length,
  });
}
