import { NextResponse } from "next/server";
import { getCurrentUser, requireCurrentUser } from "@/lib/auth/session";
import { attachHostSessionCodeCookie } from "@/lib/auth/hostCookie";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  buildSessionPublicUrl,
  generateSessionCode,
  generateSessionQrDataUrl,
} from "@/lib/sessions";
import {
  MAX_SESSIONS_PER_IP_PER_HOUR,
  SESSION_RATE_WINDOW_MS,
  extractClientIp,
  getSessionExpiresAtIso,
  hashClientIp,
  isSessionEffectivelyActive,
  runLazyExpiredSessionCleanup,
} from "@/lib/sessionLifecycle";
import {
  DICTIONARY,
  normalizeLocale,
  resolveRequestLocale,
} from "@/lib/i18n/dictionary";
import type { Session } from "@/lib/database.types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireCurrentUser();
  if (auth.response) return auth.response;

  const supabase = getSupabaseServerClient();
  await runLazyExpiredSessionCleanup(supabase);

  const url = new URL(request.url);
  const includeAll =
    auth.user.role === "admin" && url.searchParams.get("scope") !== "mine";

  let query = supabase
    .from("sessions")
    .select(
      "id, code, name, owner_id, is_active, language, created_at, closed_at"
    );

  if (!includeAll) {
    query = query.eq("owner_id", auth.user.id);
  }

  const { data: sessionsData, error } = await query
    .order("is_active", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json(
      { error: "No se pudieron obtener las sesiones." },
      { status: 500 }
    );
  }

  const sessions = (sessionsData ?? []) as Session[];
  const sessionIds = sessions.map((s) => s.id);

  const queueCounts = new Map<string, number>();
  if (sessionIds.length > 0) {
    const { data: queueRows } = await supabase
      .from("queue_items")
      .select("session_id")
      .in("session_id", sessionIds)
      .in("status", ["pending", "playing"]);

    for (const row of queueRows ?? []) {
      const sid = (row as { session_id: string }).session_id;
      queueCounts.set(sid, (queueCounts.get(sid) ?? 0) + 1);
    }
  }

  const enriched = sessions.map((session) => ({
    ...session,
    is_active: isSessionEffectivelyActive(session),
    expiresAt: getSessionExpiresAtIso(session.created_at),
    publicUrl: buildSessionPublicUrl(session.code),
    activeQueueCount: queueCounts.get(session.id) ?? 0,
  }));

  return NextResponse.json({ sessions: enriched });
}

export async function POST(request: Request) {
  let body: { name?: unknown; language?: unknown } = {};
  try {
    const rawText = await request.text();
    if (rawText.trim()) {
      body = JSON.parse(rawText) as { name?: unknown; language?: unknown };
    }
  } catch {
    return NextResponse.json(
      { error: "Invalid request body / Solicitud inválida." },
      { status: 400 }
    );
  }

  const locale = resolveRequestLocale(request, body.language);
  const language = normalizeLocale(
    typeof body.language === "string" ? body.language : locale
  ) ?? "es";

  const currentUser = await getCurrentUser();
  const supabase = getSupabaseServerClient();

  await runLazyExpiredSessionCleanup(supabase);

  const clientIp = extractClientIp(request);
  const ipHash = hashClientIp(clientIp);

  // Límite de abuso: máximo 5 sesiones por IP por hora (los administradores autenticados quedan exentos)
  if (currentUser?.role !== "admin") {
    const oneHourAgoIso = new Date(
      Date.now() - SESSION_RATE_WINDOW_MS
    ).toISOString();

    const { count: recentCount, error: rateError } = await supabase
      .from("sessions")
      .select("id", { count: "exact", head: true })
      .eq("created_ip_hash", ipHash)
      .gte("created_at", oneHourAgoIso);

    if (!rateError && (recentCount ?? 0) >= MAX_SESSIONS_PER_IP_PER_HOUR) {
      return NextResponse.json(
        {
          error: DICTIONARY[locale].apiErrors.rateLimitSessions,
          code: "RATE_LIMIT_SESSIONS",
        },
        {
          status: 429,
          headers: {
            "Retry-After": "3600",
          },
        }
      );
    }
  }

  const rawName = typeof body.name === "string" ? body.name.trim() : "";
  if (rawName.length > 80) {
    return NextResponse.json(
      {
        error:
          locale === "en"
            ? "Session name must be 80 characters or fewer."
            : "El nombre de la sesión debe tener máximo 80 caracteres.",
      },
      { status: 400 }
    );
  }

  const name = rawName || DICTIONARY[language].host.defaultSessionName;

  let created: Session | null = null;

  // Reintenta hasta 5 veces ante la remota colisión de código único
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateSessionCode();
    const { data, error } = await supabase
      .from("sessions")
      .insert({
        code,
        name,
        owner_id: currentUser?.id ?? null,
        is_active: true,
        language,
        created_ip_hash: ipHash,
      })
      .select(
        "id, code, name, owner_id, is_active, language, created_at, closed_at"
      )
      .single();

    if (!error && data) {
      created = data as Session;
      break;
    }

    if (error?.code !== "23505") {
      return NextResponse.json(
        {
          error:
            locale === "en"
              ? "Could not create session."
              : "No se pudo crear la sesión.",
        },
        { status: 500 }
      );
    }
  }

  if (!created) {
    return NextResponse.json(
      {
        error:
          locale === "en"
            ? "Could not generate a unique code. Please try again."
            : "No se pudo generar un código único. Intenta de nuevo.",
      },
      { status: 500 }
    );
  }

  const { publicUrl, qrDataUrl } = await generateSessionQrDataUrl(created.code);
  const hostUrl = `/host/${created.code}`;

  const response = NextResponse.json(
    {
      session: {
        ...created,
        expiresAt: getSessionExpiresAtIso(created.created_at),
        publicUrl,
        activeQueueCount: 0,
      },
      hostUrl,
      publicUrl,
      qrDataUrl,
    },
    { status: 201 }
  );

  // Emitir cookie httpOnly firmada para que este navegador controle /host/[code] sin login
  await attachHostSessionCodeCookie(response, created.code);

  return response;
}
