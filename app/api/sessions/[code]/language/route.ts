import { NextResponse } from "next/server";
import { authorizeSessionHost } from "@/lib/auth/hostCookie";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  getSchemaCapabilities,
  rememberSessionLanguage,
} from "@/lib/dbCompat";
import {
  DICTIONARY,
  normalizeLocale,
  resolveRequestLocale,
} from "@/lib/i18n/dictionary";

interface RouteContext {
  params: Promise<{ code: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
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

  let body: { language?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: locale === "en" ? "Invalid request." : "Solicitud inválida." },
      { status: 400 }
    );
  }

  const nextLanguage =
    typeof body.language === "string" ? normalizeLocale(body.language) : null;
  if (!nextLanguage) {
    return NextResponse.json(
      {
        error:
          locale === "en"
            ? "Invalid language. Use 'es' or 'en'."
            : "Idioma inválido. Usa 'es' o 'en'.",
      },
      { status: 400 }
    );
  }

  const supabase = getSupabaseServerClient();
  const caps = await getSchemaCapabilities(supabase);

  const { data: session, error } = await supabase
    .from("sessions")
    .select("id, code, owner_id")
    .eq("code", cleanCode)
    .maybeSingle();

  if (error || !session) {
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

  rememberSessionLanguage(session.code, nextLanguage);

  if (caps.hasSessionV2Columns) {
    const { error: updateError } = await supabase
      .from("sessions")
      .update({ language: nextLanguage })
      .eq("id", session.id);

    if (updateError) {
      return NextResponse.json(
        {
          error:
            locale === "en"
              ? "Could not update session language."
              : "No se pudo actualizar el idioma de la sesión.",
        },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ ok: true, language: nextLanguage });
}
