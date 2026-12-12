import "server-only";

import { createHmac } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getPublicSystemOwnerId } from "@/lib/dbCompat";

export const SESSION_TTL_HOURS = 12;
export const SESSION_TTL_MS = SESSION_TTL_HOURS * 60 * 60 * 1000;
export const SESSION_CLEANUP_DELETE_HOURS = 24;
export const SESSION_CLEANUP_DELETE_MS =
  SESSION_CLEANUP_DELETE_HOURS * 60 * 60 * 1000;

export const MAX_SESSIONS_PER_IP_PER_HOUR = 5;
export const SESSION_RATE_WINDOW_MS = 60 * 60 * 1000;

export const MAX_GUESTS_PER_SESSION = 50;
export const MAX_QUEUE_ITEMS_PER_SESSION = 100;

const CLEANUP_THROTTLE_MS = 5 * 60 * 1000;
let lastCleanupTimestamp = 0;

// Respaldo de rate-limit en memoria si la BD aún no tiene la columna created_ip_hash
const inMemorySessionRateHits = new Map<string, number[]>();

export function checkAndRecordInMemorySessionRate(ipHash: string): boolean {
  const now = Date.now();
  const cutoff = now - SESSION_RATE_WINDOW_MS;
  const recent = (inMemorySessionRateHits.get(ipHash) ?? []).filter(
    (ts) => ts >= cutoff
  );
  if (recent.length >= MAX_SESSIONS_PER_IP_PER_HOUR) {
    inMemorySessionRateHits.set(ipHash, recent);
    return false;
  }
  recent.push(now);
  inMemorySessionRateHits.set(ipHash, recent);
  return true;
}

export function getSessionExpiresAtMs(createdAt: string): number {
  return new Date(createdAt).getTime() + SESSION_TTL_MS;
}

export function getSessionExpiresAtIso(createdAt: string): string {
  return new Date(getSessionExpiresAtMs(createdAt)).toISOString();
}

export function isSessionExpired(session: { created_at: string }): boolean {
  const createdMs = new Date(session.created_at).getTime();
  if (!Number.isFinite(createdMs)) return false;
  return Date.now() - createdMs >= SESSION_TTL_MS;
}

export function isSessionEffectivelyActive(session: {
  is_active: boolean;
  created_at: string;
}): boolean {
  return session.is_active && !isSessionExpired(session);
}

/**
 * Extrae la IP del cliente en Vercel / proxies estándar sin confiar en texto vacío.
 */
export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp =
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("cf-connecting-ip")?.trim();
  if (realIp) return realIp;

  return "local-unknown";
}

/**
 * Genera un hash HMAC-SHA256 estable de la IP para rate-limiting en BD
 * sin almacenar direcciones IP en texto plano.
 */
export function hashClientIp(ip: string): string {
  const secret = process.env.AUTH_SECRET?.trim() || "karaoke-ip-rate-salt";
  return createHmac("sha256", secret).update(ip).digest("hex").slice(0, 32);
}

/**
 * Si una sesión ya superó las 12 horas y aún figuraba como activa, la cierra
 * automáticamente en base de datos. Devuelve true si está expirada.
 */
export async function syncSessionExpiry(
  supabase: SupabaseClient,
  session: { id: string; is_active: boolean; created_at: string }
): Promise<boolean> {
  const expired = isSessionExpired(session);
  if (expired && session.is_active) {
    await supabase
      .from("sessions")
      .update({
        is_active: false,
        closed_at: new Date().toISOString(),
      })
      .eq("id", session.id);
  }
  return expired;
}

/**
 * Limpieza perezosa (lazy cleanup) con throttle de 5 minutos:
 * 1) Marca como cerradas las sesiones activas que cumplieron 12 horas.
 * 2) Elimina sesiones públicas expiradas con más de 24 horas (y en cascada sus queue_items),
 *    manteniendo limpio el espacio en Supabase.
 */
export async function runLazyExpiredSessionCleanup(
  supabase: SupabaseClient
): Promise<void> {
  const now = Date.now();
  if (now - lastCleanupTimestamp < CLEANUP_THROTTLE_MS) {
    return;
  }
  lastCleanupTimestamp = now;

  try {
    const expiryCutoffIso = new Date(now - SESSION_TTL_MS).toISOString();
    const deleteCutoffIso = new Date(
      now - SESSION_CLEANUP_DELETE_MS
    ).toISOString();

    await supabase
      .from("sessions")
      .update({
        is_active: false,
        closed_at: new Date(now).toISOString(),
      })
      .eq("is_active", true)
      .lte("created_at", expiryCutoffIso);

    await supabase
      .from("sessions")
      .delete()
      .is("owner_id", null)
      .lte("created_at", deleteCutoffIso);

    const systemOwnerId = await getPublicSystemOwnerId(supabase);
    if (systemOwnerId) {
      await supabase
        .from("sessions")
        .delete()
        .eq("owner_id", systemOwnerId)
        .lte("created_at", deleteCutoffIso);
    }
  } catch {
    // No bloquear solicitudes de usuarios si falla una limpieza oportunista
  }
}
