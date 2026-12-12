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

  const supabase = getSupabaseServerClient();
  const caps = await getSchemaCapabilities(supabase);
  const selectFields = getSessionSelectFields(caps);

  const { data: existing, error: fetchError } = await supabase
    .from("sessions")
    .select(selectFields)
    .eq("code", cleanCode)
    .maybeSingle();

  if (fetchError) {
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

  if (!session.is_active) {
    return NextResponse.json({ session });
  }

  const { data: updated, error: updateError } = await supabase
    .from("sessions")
    .update({
      is_active: false,
      closed_at: new Date().toISOString(),
    })
    .eq("id", session.id)
    .select(selectFields)
    .single();

  if (updateError || !updated) {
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
