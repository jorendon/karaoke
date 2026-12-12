import { NextResponse } from "next/server";
import { authorizeSessionHost } from "@/lib/auth/hostCookie";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { DICTIONARY, resolveRequestLocale } from "@/lib/i18n/dictionary";

export type RemoteTvCommand =
  | "toggle-play"
  | "play"
  | "pause"
  | "toggle-queue"
  | "toggle-qr"
  | "cinema-mode"
  | "show-panels";

const ALLOWED_COMMANDS: ReadonlySet<string> = new Set([
  "toggle-play",
  "play",
  "pause",
  "toggle-queue",
  "toggle-qr",
  "cinema-mode",
  "show-panels",
]);

interface RouteContext {
  params: Promise<{ code: string }>;
}

/**
 * Envía un comando en vivo desde el control remoto del anfitrión (`/remote/[code]`)
 * hacia la pantalla de la TV (`/host/[code]`) usando Supabase Realtime Broadcast.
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

  let body: { command?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: locale === "en" ? "Invalid request." : "Solicitud inválida." },
      { status: 400 }
    );
  }

  const command =
    typeof body.command === "string" && ALLOWED_COMMANDS.has(body.command)
      ? (body.command as RemoteTvCommand)
      : null;

  if (!command) {
    return NextResponse.json(
      {
        error:
          locale === "en"
            ? "Invalid remote command."
            : "Comando de control remoto inválido.",
      },
      { status: 400 }
    );
  }

  const supabase = getSupabaseServerClient();
  const { data: session, error } = await supabase
    .from("sessions")
    .select("id, code, owner_id, is_active")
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

  const channel = supabase.channel(`karaoke-remote-${session.id}`);
  try {
    const result = await channel.httpSend("remote-command", {
      command,
      ts: Date.now(),
    });

    if (!result.success) {
      return NextResponse.json(
        {
          error:
            locale === "en"
              ? "Could not send command to TV."
              : "No se pudo enviar el comando a la TV.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true, command });
  } finally {
    await supabase.removeChannel(channel);
  }
}
