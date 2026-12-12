import { NextResponse } from "next/server";
import { authorizeSessionHost } from "@/lib/auth/hostCookie";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  getSchemaCapabilities,
  getSessionSelectFields,
  normalizeSessionRow,
} from "@/lib/dbCompat";
import { DICTIONARY, resolveRequestLocale } from "@/lib/i18n/dictionary";
import type { Session } from "@/lib/database.types";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ code: string }>;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request, context: RouteContext) {
  const locale = resolveRequestLocale(request);
  const { code } = await context.params;
  const rawCode = code?.trim() ?? "";
  const cleanCode = rawCode.toLowerCase();

  let fallbackSessionId: string | null = null;
  try {
    const rawText = await request.text();
    if (rawText.trim()) {
      const parsed = JSON.parse(rawText) as { sessionId?: unknown };
      if (
        typeof parsed.sessionId === "string" &&
        UUID_RE.test(parsed.sessionId.trim())
      ) {
        fallbackSessionId = parsed.sessionId.trim();
      }
    }
  } catch {
    // Cuerpo opcional; ignorar si no es JSON
  }

  if (!cleanCode && !fallbackSessionId) {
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
  const selectFields = getSessionSelectFields(caps);

  let existing: unknown = null;
  let fetchError: unknown = null;

  if (cleanCode) {
    const res = await supabase
      .from("sessions")
      .select(selectFields)
      .eq("code", cleanCode)
      .maybeSingle();
    existing = res.data;
    fetchError = res.error;

    // Respaldo case-insensitive para códigos históricos en mayúsculas/mixtos
    if (!fetchError && !existing) {
      const escapedCode = cleanCode.replace(/[%_]/g, "\\$&");
      const ilikeRes = await supabase
        .from("sessions")
        .select(selectFields)
        .ilike("code", escapedCode)
        .limit(1)
        .maybeSingle();
      existing = ilikeRes.data;
      fetchError = ilikeRes.error;
    }
  }

  if (!fetchError && !existing && fallbackSessionId) {
    const byIdRes = await supabase
      .from("sessions")
      .select(selectFields)
      .eq("id", fallbackSessionId)
      .maybeSingle();
    existing = byIdRes.data;
    fetchError = byIdRes.error;
  }

  if (fetchError) {
    console.error("[POST /api/sessions/[code]/close] Fetch error:", fetchError);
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

  if (!existing) {
    return NextResponse.json(
      { error: DICTIONARY[locale].apiErrors.sessionNotFound },
      { status: 404 }
    );
  }

  const session = normalizeSessionRow(
    existing as unknown as Omit<Session, "language"> & {
      language?: string | null;
    }
  );

  const auth = await authorizeSessionHost(
    {
      code: session.code,
      owner_id: session.owner_id,
    },
    request
  );

  if (!auth.authorized) {
    console.warn("[POST /api/sessions/[code]/close] Unauthorized close attempt", {
      code: session.code,
      hasUser: Boolean(auth.user),
      role: auth.user?.role ?? null,
    });
    return NextResponse.json(
      { error: DICTIONARY[locale].apiErrors.unauthorizedHost },
      { status: 403 }
    );
  }

  if (!session.is_active) {
    return NextResponse.json({
      session: {
        ...session,
        closed_at: session.closed_at ?? new Date().toISOString(),
      },
    });
  }

  const closedAt = new Date().toISOString();
  const { data: updated, error: updateError } = await supabase
    .from("sessions")
    .update({
      is_active: false,
      closed_at: closedAt,
    })
    .eq("id", session.id)
    .select(selectFields)
    .single();

  if (updateError || !updated) {
    console.error(
      "[POST /api/sessions/[code]/close] Update error:",
      updateError
    );
    return NextResponse.json(
      {
        error:
          locale === "en"
            ? "Could not close session."
            : "No se pudo cerrar la sesión.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    session: normalizeSessionRow(
      updated as unknown as Omit<Session, "language"> & {
        language?: string | null;
      }
    ),
  });
}
