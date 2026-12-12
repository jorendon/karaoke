import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppLocale, Session } from "@/lib/database.types";
import { unpackSessionMeta } from "@/lib/sessionMetaCodec";

export const PUBLIC_SYSTEM_USERNAME = "__public_sessions__";
// Hash bcrypt válido para una contraseña imposible; además is_active = false bloquea cualquier login
const DISABLED_BCRYPT_HASH =
  "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

export interface SchemaCapabilities {
  hasSessionV2Columns: boolean;
  hasSessionV3GeoColumns: boolean;
  hasQueueAvatarColumn: boolean;
}

const CAPABILITIES_TTL_MS = 60 * 1000;
let cachedCapabilities: {
  value: SchemaCapabilities;
  expiresAt: number;
} | null = null;

let cachedPublicOwnerId: string | null = null;
const sessionLanguageFallback = new Map<string, AppLocale>();

/**
 * Detecta qué migraciones (002 y 003) ya fueron aplicadas en Supabase.
 * Se cachea 60s para auto-actualizarse sin redeploy cuando se apliquen.
 */
export async function getSchemaCapabilities(
  supabase: SupabaseClient
): Promise<SchemaCapabilities> {
  const now = Date.now();
  if (cachedCapabilities && cachedCapabilities.expiresAt > now) {
    return cachedCapabilities.value;
  }

  const [sessionsV2Check, sessionsV3Check, queueCheck] = await Promise.all([
    supabase
      .from("sessions")
      .select("id, language, created_ip_hash", { head: true })
      .limit(1),
    supabase
      .from("sessions")
      .select("id, geo_country, geo_region, geo_city, device_label", {
        head: true,
      })
      .limit(1),
    supabase.from("queue_items").select("id, avatar_id", { head: true }).limit(1),
  ]);

  const value: SchemaCapabilities = {
    hasSessionV2Columns: !sessionsV2Check.error,
    hasSessionV3GeoColumns: !sessionsV3Check.error,
    hasQueueAvatarColumn: !queueCheck.error,
  };

  cachedCapabilities = {
    value,
    expiresAt: now + CAPABILITIES_TTL_MS,
  };

  return value;
}

export function getSessionSelectFields(caps: SchemaCapabilities): string {
  const fields = ["id", "code", "name", "owner_id", "is_active"];
  if (caps.hasSessionV2Columns) {
    fields.push("language");
  }
  if (caps.hasSessionV3GeoColumns) {
    fields.push("geo_country", "geo_region", "geo_city", "device_label");
  }
  fields.push("created_at", "closed_at");
  return fields.join(", ");
}

export function getQueueSelectFields(caps: SchemaCapabilities): string {
  return caps.hasQueueAvatarColumn
    ? "id, session_id, song_id, youtube_video_id, title, artist, requested_by, avatar_id, position, status, created_at"
    : "id, session_id, song_id, youtube_video_id, title, artist, requested_by, position, status, created_at";
}

export function rememberSessionLanguage(code: string, lang: AppLocale): void {
  sessionLanguageFallback.set(code.trim().toLowerCase(), lang);
}

export function getRememberedSessionLanguage(code: string): AppLocale | null {
  return sessionLanguageFallback.get(code.trim().toLowerCase()) ?? null;
}

export function normalizeSessionRow(
  row: Omit<Session, "language"> & { language?: string | null }
): Session {
  const rawLang =
    row.language === "en" || row.language === "es"
      ? row.language
      : getRememberedSessionLanguage(row.code) ?? "es";

  const meta = unpackSessionMeta(row.name, {
    geo_country: row.geo_country,
    geo_region: row.geo_region,
    geo_city: row.geo_city,
    device_label: row.device_label,
  });

  return {
    ...row,
    name: meta.name,
    language: rawLang,
    geo_country: meta.geo_country,
    geo_region: meta.geo_region,
    geo_city: meta.geo_city,
    device_label: meta.device_label,
  };
}

/**
 * Obtiene o crea una fila técnica inactiva en app_users para respaldar sesiones
 * públicas cuando la BD aún conserva `sessions.owner_id NOT NULL` (antes de la migración 002).
 */
export async function getPublicSystemOwnerId(
  supabase: SupabaseClient
): Promise<string | null> {
  if (cachedPublicOwnerId) return cachedPublicOwnerId;

  const { data: existing } = await supabase
    .from("app_users")
    .select("id")
    .eq("username", PUBLIC_SYSTEM_USERNAME)
    .maybeSingle();

  if (existing && typeof (existing as { id?: unknown }).id === "string") {
    cachedPublicOwnerId = (existing as { id: string }).id;
    return cachedPublicOwnerId;
  }

  const { data: inserted, error } = await supabase
    .from("app_users")
    .insert({
      username: PUBLIC_SYSTEM_USERNAME,
      password_hash: DISABLED_BCRYPT_HASH,
      display_name: "Sesiones Públicas",
      role: "host",
      is_active: false,
    })
    .select("id")
    .single();

  if (!error && inserted && typeof (inserted as { id?: unknown }).id === "string") {
    cachedPublicOwnerId = (inserted as { id: string }).id;
    return cachedPublicOwnerId;
  }

  // En caso de carrera concurrente por unique username, re-leer
  const { data: retry } = await supabase
    .from("app_users")
    .select("id")
    .eq("username", PUBLIC_SYSTEM_USERNAME)
    .maybeSingle();

  if (retry && typeof (retry as { id?: unknown }).id === "string") {
    cachedPublicOwnerId = (retry as { id: string }).id;
    return cachedPublicOwnerId;
  }

  return null;
}

export async function isPublicSessionOwner(
  supabase: SupabaseClient,
  ownerId: string | null | undefined
): Promise<boolean> {
  if (!ownerId) return true;
  if (cachedPublicOwnerId) {
    return ownerId === cachedPublicOwnerId;
  }
  const systemId = await getPublicSystemOwnerId(supabase);
  return Boolean(systemId && ownerId === systemId);
}
