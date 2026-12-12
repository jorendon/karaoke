import type { SessionGeoAndDevice } from "@/lib/sessionGeo";

const META_SEP = "\u2063m:";
const PACKED_META_RE = /\u2063m:([^\u2063]*)$/;

function sanitizeField(value: string | null | undefined, maxLen: number): string {
  if (!value) return "";
  return value
    .replace(/[\u0000-\u001f\u007f\u2063|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

/**
 * Empaqueta geo (país/región/ciudad aproximados) y dispositivo en `sessions.name`
 * SOLO cuando la BD aún no tiene las columnas nativas de la migración 003.
 */
export function packSessionNameWithMeta(
  name: string,
  meta: SessionGeoAndDevice
): string {
  const cleanName = stripPackedSessionMeta(name);
  const country = sanitizeField(meta.geo_country, 8).toUpperCase();
  const region = sanitizeField(meta.geo_region, 40);
  const city = sanitizeField(meta.geo_city, 60);
  const device = sanitizeField(meta.device_label, 48);

  if (!country && !region && !city && !device) {
    return cleanName;
  }

  return `${cleanName}${META_SEP}${country}|${region}|${city}|${device}`;
}

export function stripPackedSessionMeta(rawName: string | null | undefined): string {
  if (!rawName) return "";
  return rawName.replace(PACKED_META_RE, "").trim();
}

export function unpackSessionMeta(
  rawName: string | null | undefined,
  nativeFields?: {
    geo_country?: string | null;
    geo_region?: string | null;
    geo_city?: string | null;
    device_label?: string | null;
  }
): { name: string } & SessionGeoAndDevice {
  const raw = rawName ?? "";
  const match = raw.match(PACKED_META_RE);
  const cleanName = raw.replace(PACKED_META_RE, "").trim();

  let packedCountry: string | null = null;
  let packedRegion: string | null = null;
  let packedCity: string | null = null;
  let packedDevice: string | null = null;

  if (match && typeof match[1] === "string") {
    const [c = "", r = "", ci = "", d = ""] = match[1].split("|");
    packedCountry = c.trim() ? c.trim().toUpperCase() : null;
    packedRegion = r.trim() || null;
    packedCity = ci.trim() || null;
    packedDevice = d.trim() || null;
  }

  return {
    name: cleanName,
    geo_country: nativeFields?.geo_country?.trim() || packedCountry,
    geo_region: nativeFields?.geo_region?.trim() || packedRegion,
    geo_city: nativeFields?.geo_city?.trim() || packedCity,
    device_label: nativeFields?.device_label?.trim() || packedDevice,
  };
}
