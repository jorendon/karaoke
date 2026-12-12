import { NextResponse } from "next/server";
import { authorizeSessionHost } from "@/lib/auth/hostCookie";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { syncSessionExpiry } from "@/lib/sessionLifecycle";
import { getQueueSelectFields, getSchemaCapabilities } from "@/lib/dbCompat";
import { normalizeQueueItem } from "@/lib/requesterCodec";
import { DICTIONARY, resolveRequestLocale } from "@/lib/i18n/dictionary";
import type { QueueItem } from "@/lib/database.types";

interface RouteContext {
  params: Promise<{ code: string }>;
}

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

  let markCurrentAs: "played" | "skipped" = "played";
  try {
    const body = (await request.json()) as { markAs?: unknown };
    if (body?.markAs === "skipped") {
      markCurrentAs = "skipped";
    }
  } catch {
    // Body vacío es completamente válido
  }

  const supabase = getSupabaseServerClient();
  const caps = await getSchemaCapabilities(supabase);

  const { data: session, error: sessionError } = await supabase
    .from("sessions")
    .select("id, code, owner_id, is_active, created_at")
    .eq("code", cleanCode)
    .maybeSingle();

  if (sessionError) {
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

  if (!session) {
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

  const expired = await syncSessionExpiry(supabase, session);
  if (expired || !session.is_active) {
    return NextResponse.json(
      { error: DICTIONARY[locale].apiErrors.sessionEnded },
      { status: 409 }
    );
  }

  const { error: markError } = await supabase
    .from("queue_items")
    .update({ status: markCurrentAs })
    .eq("session_id", session.id)
    .eq("status", "playing");

  if (markError) {
    return NextResponse.json(
      {
        error:
          locale === "en"
            ? "Could not update current song."
            : "No se pudo actualizar la canción actual.",
      },
      { status: 500 }
    );
  }

  const queueSelect = getQueueSelectFields(caps);
  const { data: nextPending, error: nextError } = await supabase
    .from("queue_items")
    .select(queueSelect)
    .eq("session_id", session.id)
    .eq("status", "pending")
    .order("position", { ascending: true })
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (nextError) {
    return NextResponse.json(
      {
        error:
          locale === "en"
            ? "Could not find next song."
            : "No se pudo buscar la siguiente canción.",
      },
      { status: 500 }
    );
  }

  if (!nextPending) {
    return NextResponse.json({ current: null });
  }

  const nextId = (nextPending as unknown as { id: string }).id;
  const { data: promoted, error: promoteError } = await supabase
    .from("queue_items")
    .update({ status: "playing" })
    .eq("id", nextId)
    .select(queueSelect)
    .single();

  if (promoteError || !promoted) {
    return NextResponse.json(
      {
        error:
          locale === "en"
            ? "Could not start next song."
            : "No se pudo iniciar la siguiente canción.",
      },
      { status: 500 }
    );
  }

  const normalized = normalizeQueueItem(
    promoted as unknown as Omit<QueueItem, "avatar_id"> & {
      avatar_id?: string | null;
    }
  );
  return NextResponse.json({ current: normalized });
}
