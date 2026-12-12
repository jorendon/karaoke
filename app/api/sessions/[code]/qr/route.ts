import { NextResponse } from "next/server";
import { authorizeSessionHost } from "@/lib/auth/hostCookie";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { generateSessionQrDataUrl } from "@/lib/sessions";
import { stripPackedSessionMeta } from "@/lib/sessionMetaCodec";
import { DICTIONARY, resolveRequestLocale } from "@/lib/i18n/dictionary";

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
  const { data: session, error } = await supabase
    .from("sessions")
    .select("id, code, name, owner_id, is_active")
    .eq("code", cleanCode)
    .maybeSingle();

  if (error) {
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

  const auth = await authorizeSessionHost(
    {
      code: session.code,
      owner_id: session.owner_id,
    },
    request
  );
  if (!auth.authorized) {
    return NextResponse.json(
      { error: DICTIONARY[locale].apiErrors.unauthorizedHost },
      { status: 403 }
    );
  }

  const { publicUrl, qrDataUrl } = await generateSessionQrDataUrl(
    session.code
  );

  return NextResponse.json(
    {
      code: session.code,
      name: stripPackedSessionMeta(session.name),
      publicUrl,
      qrDataUrl,
      generatedAt: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
