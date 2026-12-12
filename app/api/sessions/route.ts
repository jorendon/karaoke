import { NextResponse } from "next/server";
import {
  getCurrentUser,
  isAdminRole,
  requireCurrentUser,
} from "@/lib/auth/session";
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
  checkAndRecordInMemorySessionRate,
  extractClientIp,
  getSessionExpiresAtIso,
  hashClientIp,
  isSessionEffectivelyActive,
  runLazyExpiredSessionCleanup,
} from "@/lib/sessionLifecycle";
import {
  getPublicSystemOwnerId,
  getSchemaCapabilities,
  getSessionSelectFields,
  normalizeSessionRow,
  rememberSessionLanguage,
} from "@/lib/dbCompat";
import { extractSessionGeoAndDevice } from "@/lib/sessionGeo";
import { packSessionNameWithMeta } from "@/lib/sessionMetaCodec";
import {
  DICTIONARY,
  normalizeLocale,
  resolveRequestLocale,
} from "@/lib/i18n/dictionary";
import type { Session } from "@/lib/database.types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireCurrentUser(request);
  if (auth.response) return auth.response;

  const supabase = getSupabaseServerClient();
  const [caps, publicSystemOwnerId] = await Promise.all([
    getSchemaCapabilities(supabase),
    getPublicSystemOwnerId(supabase),
    runLazyExpiredSessionCleanup(supabase),
  ]);

  const isAdmin = isAdminRole(auth.user.role);
  const url = new URL(request.url);
  const includeAll = isAdmin && url.searchParams.get("scope") !== "mine";

  let query = supabase
    .from("sessions")
    .select(getSessionSelectFields(caps));

  if (!includeAll) {
    query = query.eq("owner_id", auth.user.id);
  }

  const { data: sessionsData, error } = await query
    .order("is_active", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    console.error("[GET /api/sessions] Supabase error:", error);
    return NextResponse.json(
      { error: "No se pudieron obtener las sesiones." },
      { status: 500 }
    );
  }

  const sessions = (
    (sessionsData ?? []) as unknown as Array<
      Omit<Session, "language"> & { language?: string | null }
    >
  ).map((row) => normalizeSessionRow(row));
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

  const enriched = sessions.map((session) => {
    const isPublic =
      !session.owner_id ||
      Boolean(publicSystemOwnerId && session.owner_id === publicSystemOwnerId);
    return {
      ...session,
      owner_id: isPublic ? null : session.owner_id,
      geo_country: isAdmin ? session.geo_country ?? null : undefined,
      geo_region: isAdmin ? session.geo_region ?? null : undefined,
      geo_city: isAdmin ? session.geo_city ?? null : undefined,
      device_label: isAdmin ? session.device_label ?? null : undefined,
      is_active: isSessionEffectivelyActive(session),
      expiresAt: getSessionExpiresAtIso(session.created_at),
      publicUrl: buildSessionPublicUrl(session.code, session.language),
      activeQueueCount: queueCounts.get(session.id) ?? 0,
    };
  });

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
  const language =
    normalizeLocale(
      typeof body.language === "string" ? body.language : locale
    ) ?? "es";

  const currentUser = await getCurrentUser(request);
  const isAdmin = isAdminRole(currentUser?.role);
  const supabase = getSupabaseServerClient();

  const [caps] = await Promise.all([
    getSchemaCapabilities(supabase),
    runLazyExpiredSessionCleanup(supabase),
  ]);

  const clientIp = extractClientIp(request);
  const ipHash = hashClientIp(clientIp);
  const geoAndDevice = extractSessionGeoAndDevice(request);

  // Límite de abuso: máximo 5 sesiones por IP por hora (admins exentos)
  if (!isAdmin) {
    if (caps.hasSessionV2Columns) {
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
    } else if (!checkAndRecordInMemorySessionRate(ipHash)) {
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
  const storedName = caps.hasSessionV3GeoColumns
    ? name
    : packSessionNameWithMeta(name, geoAndDevice);

  // Si la BD aún tiene owner_id NOT NULL (esquema v1), usar el dueño técnico inactivo
  let resolvedOwnerId: string | null = currentUser?.id ?? null;
  if (!resolvedOwnerId && !caps.hasSessionV2Columns) {
    resolvedOwnerId = await getPublicSystemOwnerId(supabase);
    if (!resolvedOwnerId) {
      console.error(
        "[POST /api/sessions] Could not obtain fallback public system owner in app_users"
      );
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

  let created: Session | null = null;
  const selectFields = getSessionSelectFields(caps);

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateSessionCode();
    const insertPayload: Record<string, unknown> = {
      code,
      name: storedName,
      owner_id: resolvedOwnerId,
      is_active: true,
    };

    if (caps.hasSessionV2Columns) {
      insertPayload.language = language;
      insertPayload.created_ip_hash = ipHash;
    }

    if (caps.hasSessionV3GeoColumns) {
      insertPayload.geo_country = geoAndDevice.geo_country;
      insertPayload.geo_region = geoAndDevice.geo_region;
      insertPayload.geo_city = geoAndDevice.geo_city;
      insertPayload.device_label = geoAndDevice.device_label;
    }

    const { data, error } = await supabase
      .from("sessions")
      .insert(insertPayload)
      .select(selectFields)
      .single();

    if (!error && data) {
      rememberSessionLanguage(code, language);
      created = normalizeSessionRow(
        data as unknown as Omit<Session, "language"> & {
          language?: string | null;
        }
      );
      break;
    }

    // Si v2 tenía columnas pero owner_id seguía NOT NULL (23502), resolver owner técnico y reintentar
    if (error?.code === "23502" && !resolvedOwnerId) {
      const fallbackOwner = await getPublicSystemOwnerId(supabase);
      if (fallbackOwner) {
        resolvedOwnerId = fallbackOwner;
        continue;
      }
    }

    if (error?.code !== "23505") {
      console.error("[POST /api/sessions] Insert failed:", error);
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

  const { publicUrl, qrDataUrl } = await generateSessionQrDataUrl(
    created.code,
    language
  );
  const hostUrl = `/host/${created.code}`;

  const responseSession = {
    ...created,
    language,
    geo_country: isAdmin ? created.geo_country ?? null : undefined,
    geo_region: isAdmin ? created.geo_region ?? null : undefined,
    geo_city: isAdmin ? created.geo_city ?? null : undefined,
    device_label: isAdmin ? created.device_label ?? null : undefined,
    expiresAt: getSessionExpiresAtIso(created.created_at),
    publicUrl,
    activeQueueCount: 0,
  };

  const response = NextResponse.json(
    {
      session: responseSession,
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
