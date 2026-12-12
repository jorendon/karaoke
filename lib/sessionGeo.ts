import type { AppLocale } from "@/lib/database.types";

export interface SessionGeoAndDevice {
  geo_country: string | null;
  geo_region: string | null;
  geo_city: string | null;
  device_label: string | null;
}

const US_STATE_NAMES: Record<string, string> = {
  AL: "Alabama",
  AK: "Alaska",
  AZ: "Arizona",
  AR: "Arkansas",
  CA: "California",
  CO: "Colorado",
  CT: "Connecticut",
  DE: "Delaware",
  DC: "Washington, D.C.",
  FL: "Florida",
  GA: "Georgia",
  HI: "Hawaii",
  ID: "Idaho",
  IL: "Illinois",
  IN: "Indiana",
  IA: "Iowa",
  KS: "Kansas",
  KY: "Kentucky",
  LA: "Louisiana",
  ME: "Maine",
  MD: "Maryland",
  MA: "Massachusetts",
  MI: "Michigan",
  MN: "Minnesota",
  MS: "Mississippi",
  MO: "Missouri",
  MT: "Montana",
  NE: "Nebraska",
  NV: "Nevada",
  NH: "New Hampshire",
  NJ: "New Jersey",
  NM: "New Mexico",
  NY: "New York",
  NC: "North Carolina",
  ND: "North Dakota",
  OH: "Ohio",
  OK: "Oklahoma",
  OR: "Oregon",
  PA: "Pennsylvania",
  PR: "Puerto Rico",
  RI: "Rhode Island",
  SC: "South Carolina",
  SD: "South Dakota",
  TN: "Tennessee",
  TX: "Texas",
  UT: "Utah",
  VT: "Vermont",
  VA: "Virginia",
  WA: "Washington",
  WV: "West Virginia",
  WI: "Wisconsin",
  WY: "Wyoming",
};

function decodeHeaderValue(raw: string | null, maxLen: number): string | null {
  if (!raw) return null;
  let value = raw.trim();
  if (!value) return null;

  try {
    value = decodeURIComponent(value);
  } catch {
    // Mantener el valor original si contiene secuencias '%' inválidas
  }

  // Limpiar caracteres de control y separadores reservados
  value = value
    .replace(/[\u0000-\u001f\u007f\u2063|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!value) return null;
  return value.slice(0, maxLen);
}

/**
 * Extrae país, región y ciudad aproximados desde los headers de geolocalización
 * de Vercel y resume dispositivo/navegador desde User-Agent.
 * Nunca lee ni almacena la dirección IP en claro.
 */
export function extractSessionGeoAndDevice(
  request: Request
): SessionGeoAndDevice {
  const headers = request.headers;

  const rawCountry = decodeHeaderValue(
    headers.get("x-vercel-ip-country"),
    8
  );
  const geo_country = rawCountry ? rawCountry.toUpperCase() : null;

  const geo_region = decodeHeaderValue(
    headers.get("x-vercel-ip-country-region"),
    40
  );
  const geo_city = decodeHeaderValue(headers.get("x-vercel-ip-city"), 60);
  const device_label = parseDeviceLabel(headers.get("user-agent"));

  return {
    geo_country,
    geo_region,
    geo_city,
    device_label,
  };
}

/**
 * Resume un User-Agent en una etiqueta corta de dispositivo + navegador
 * (ej. "iPhone Safari", "Android Chrome", "Samsung TV", "Mac Chrome").
 */
export function parseDeviceLabel(
  userAgent: string | null | undefined
): string | null {
  if (!userAgent) return null;
  const ua = userAgent.trim();
  if (!ua) return null;

  // Smart TVs
  if (/Tizen|SMART-TV|SamsungBrowser.*TV/i.test(ua)) return "Samsung TV";
  if (/Web0S|webOS|NetCast/i.test(ua)) return "LG TV";
  if (/AFT[A-Z0-9]+|FireTV/i.test(ua)) return "Fire TV";
  if (/GoogleTV|Android TV|BRAVIA|MIBOX|SHIELD/i.test(ua)) return "Android TV";
  if (/Roku/i.test(ua)) return "Roku TV";
  if (/AppleTV/i.test(ua)) return "Apple TV";

  // Navegador
  let browser = "";
  if (/CriOS\//i.test(ua)) {
    browser = "Chrome";
  } else if (/FxiOS\//i.test(ua)) {
    browser = "Firefox";
  } else if (/EdgiOS\/|EdgA\/|Edg\//i.test(ua)) {
    browser = "Edge";
  } else if (/SamsungBrowser\//i.test(ua)) {
    browser = "Samsung Internet";
  } else if (/OPR\/|OPiOS\//i.test(ua)) {
    browser = "Opera";
  } else if (/Firefox\//i.test(ua)) {
    browser = "Firefox";
  } else if (/Chrome\/|Chromium\//i.test(ua)) {
    browser = "Chrome";
  } else if (/Safari\//i.test(ua)) {
    browser = "Safari";
  }

  // Dispositivo / SO
  let device = "";
  if (/iPhone/i.test(ua)) {
    device = "iPhone";
  } else if (/iPad/i.test(ua)) {
    device = "iPad";
  } else if (/Android/i.test(ua)) {
    device = /Mobile/i.test(ua) ? "Android" : "Android Tablet";
  } else if (/Macintosh|Mac OS X/i.test(ua)) {
    device = "Mac";
  } else if (/Windows/i.test(ua)) {
    device = "Windows";
  } else if (/CrOS/i.test(ua)) {
    device = "ChromeOS";
  } else if (/Linux/i.test(ua)) {
    device = "Linux";
  }

  if (device && browser) return `${device} ${browser}`;
  if (device) return device;
  if (browser) return browser;

  if (/curl\//i.test(ua)) return "curl";
  if (/python/i.test(ua)) return "Script";
  return null;
}

/**
 * Formatea ciudad, región y país aproximados para mostrar en el dashboard admin
 * (ej. "Orlando, Florida, US").
 */
export function formatSessionLocation(geo: {
  geo_city?: string | null;
  geo_region?: string | null;
  geo_country?: string | null;
}): string | null {
  const country = geo.geo_country?.trim().toUpperCase() || null;
  const rawRegion = geo.geo_region?.trim() || null;
  const city = geo.geo_city?.trim() || null;

  const region =
    country === "US" && rawRegion && US_STATE_NAMES[rawRegion.toUpperCase()]
      ? US_STATE_NAMES[rawRegion.toUpperCase()]
      : rawRegion;

  const parts: string[] = [];
  if (city) parts.push(city);
  if (
    region &&
    (!city || region.toLowerCase() !== city.toLowerCase())
  ) {
    parts.push(region);
  }
  if (country) parts.push(country);

  return parts.length > 0 ? parts.join(", ") : null;
}

/**
 * Formatea una fecha ISO como tiempo relativo amigable en ES o EN
 * (ej. "hace 5 min" / "5 min ago").
 */
export function formatRelativeTime(
  isoDate: string,
  locale: AppLocale,
  nowMs = Date.now()
): string {
  const targetMs = new Date(isoDate).getTime();
  if (!Number.isFinite(targetMs)) return "";

  const diffSeconds = Math.max(0, Math.floor((nowMs - targetMs) / 1000));

  if (diffSeconds < 60) {
    return locale === "en" ? "just now" : "hace un momento";
  }

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return locale === "en"
      ? `${diffMinutes} min ago`
      : `hace ${diffMinutes} min`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return locale === "en"
      ? `${diffHours} hr ago`
      : `hace ${diffHours} h`;
  }

  const diffDays = Math.floor(diffHours / 24);
  if (locale === "en") {
    return diffDays === 1 ? "1 day ago" : `${diffDays} days ago`;
  }
  return diffDays === 1 ? "hace 1 día" : `hace ${diffDays} días`;
}
