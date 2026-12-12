/**
 * 20 preset party avatars generated locally as emoji-free SVG faces.
 * Varied skin tones, hairstyles, expressions, accessories, and backdrop colors.
 */

export type HairStyle =
  | "afro"
  | "bob"
  | "curly"
  | "spiky"
  | "sidePart"
  | "longWaves"
  | "bun"
  | "mohawk"
  | "buzz"
  | "bangs"
  | "twinPuffs"
  | "swept";

export type AccessoryType =
  | "none"
  | "roundGlasses"
  | "sunglasses"
  | "headphones"
  | "headband"
  | "beanie"
  | "beret"
  | "cap"
  | "earrings"
  | "headsetMic"
  | "bow";

export type ExpressionType = "smile" | "grin" | "wink" | "singing" | "happy";

export interface AvatarPreset {
  id: string;
  labelEs: string;
  labelEn: string;
  bg: string;
  bgRing: string;
  skin: string;
  cheek: string;
  hairColor: string;
  hairStyle: HairStyle;
  accessory: AccessoryType;
  accessoryColor: string;
  shirtColor: string;
  expression: ExpressionType;
  facialHair?: "mustache" | "goatee";
}

export const AVATAR_PRESETS: readonly AvatarPreset[] = [
  {
    id: "av-01",
    labelEs: "Estrella Pop",
    labelEn: "Pop Star",
    bg: "#f59e0b",
    bgRing: "#fde68a",
    skin: "#f3c6a5",
    cheek: "#f28b82",
    hairColor: "#271c19",
    hairStyle: "longWaves",
    accessory: "headsetMic",
    accessoryColor: "#111827",
    shirtColor: "#e11d48",
    expression: "singing",
  },
  {
    id: "av-02",
    labelEs: "Ritmo Funk",
    labelEn: "Funk Groove",
    bg: "#8b5cf6",
    bgRing: "#ddd6fe",
    skin: "#8d5524",
    cheek: "#b56b45",
    hairColor: "#18141c",
    hairStyle: "afro",
    accessory: "sunglasses",
    accessoryColor: "#fbbf24",
    shirtColor: "#14b8a6",
    expression: "grin",
  },
  {
    id: "av-03",
    labelEs: "Indie Vibes",
    labelEn: "Indie Vibes",
    bg: "#06b6d4",
    bgRing: "#a5f3fc",
    skin: "#e0ac69",
    cheek: "#df8a70",
    hairColor: "#3b2314",
    hairStyle: "curly",
    accessory: "roundGlasses",
    accessoryColor: "#f8fafc",
    shirtColor: "#f97316",
    expression: "smile",
  },
  {
    id: "av-04",
    labelEs: "Rockero",
    labelEn: "Rocker",
    bg: "#f43f5e",
    bgRing: "#fecdd3",
    skin: "#f7d5ba",
    cheek: "#f29a9a",
    hairColor: "#111827",
    hairStyle: "mohawk",
    accessory: "earrings",
    accessoryColor: "#facc15",
    shirtColor: "#1f2937",
    expression: "wink",
  },
  {
    id: "av-05",
    labelEs: "DJ Fiesta",
    labelEn: "Party DJ",
    bg: "#10b981",
    bgRing: "#a7f3d0",
    skin: "#c68642",
    cheek: "#c96d54",
    hairColor: "#1f1a17",
    hairStyle: "buzz",
    accessory: "headphones",
    accessoryColor: "#f59e0b",
    shirtColor: "#312e81",
    expression: "grin",
    facialHair: "goatee",
  },
  {
    id: "av-06",
    labelEs: "Diva Disco",
    labelEn: "Disco Diva",
    bg: "#ec4899",
    bgRing: "#fbcfe8",
    skin: "#6b3e26",
    cheek: "#94524a",
    hairColor: "#1c1917",
    hairStyle: "twinPuffs",
    accessory: "earrings",
    accessoryColor: "#fde047",
    shirtColor: "#7c3aed",
    expression: "singing",
  },
  {
    id: "av-07",
    labelEs: "Clásico 80s",
    labelEn: "80s Classic",
    bg: "#3b82f6",
    bgRing: "#bfdbfe",
    skin: "#f1c27d",
    cheek: "#e6907d",
    hairColor: "#6d4c2f",
    hairStyle: "spiky",
    accessory: "headband",
    accessoryColor: "#ef4444",
    shirtColor: "#0f766e",
    expression: "happy",
  },
  {
    id: "av-08",
    labelEs: "Bohemio",
    labelEn: "Bohemian",
    bg: "#f97316",
    bgRing: "#fed7aa",
    skin: "#d8a47f",
    cheek: "#d67d6a",
    hairColor: "#2d1b13",
    hairStyle: "bob",
    accessory: "beret",
    accessoryColor: "#be123c",
    shirtColor: "#1e293b",
    expression: "smile",
  },
  {
    id: "av-09",
    labelEs: "Romántico",
    labelEn: "Balladeer",
    bg: "#6366f1",
    bgRing: "#c7d2fe",
    skin: "#f5cfb3",
    cheek: "#ee9595",
    hairColor: "#8b4513",
    hairStyle: "sidePart",
    accessory: "none",
    accessoryColor: "#ffffff",
    shirtColor: "#db2777",
    expression: "singing",
    facialHair: "mustache",
  },
  {
    id: "av-10",
    labelEs: "Urbano",
    labelEn: "Street Style",
    bg: "#14b8a6",
    bgRing: "#99f6e4",
    skin: "#a5693d",
    cheek: "#b3624d",
    hairColor: "#171717",
    hairStyle: "swept",
    accessory: "cap",
    accessoryColor: "#eab308",
    shirtColor: "#0f172a",
    expression: "wink",
  },
  {
    id: "av-11",
    labelEs: "Dulce Pop",
    labelEn: "Sweet Pop",
    bg: "#a855f7",
    bgRing: "#e9d5ff",
    skin: "#f8d8c0",
    cheek: "#f598a8",
    hairColor: "#c2410c",
    hairStyle: "bun",
    accessory: "bow",
    accessoryColor: "#fb7185",
    shirtColor: "#0284c7",
    expression: "happy",
  },
  {
    id: "av-12",
    labelEs: "Acústico",
    labelEn: "Acoustic",
    bg: "#84cc16",
    bgRing: "#d9f99d",
    skin: "#d99b66",
    cheek: "#cf775e",
    hairColor: "#422006",
    hairStyle: "sidePart",
    accessory: "beanie",
    accessoryColor: "#1d4ed8",
    shirtColor: "#7c2d12",
    expression: "smile",
  },
  {
    id: "av-13",
    labelEs: "Neón",
    labelEn: "Neon Wave",
    bg: "#0ea5e9",
    bgRing: "#bae6fd",
    skin: "#8d5524",
    cheek: "#ad604b",
    hairColor: "#f43f5e",
    hairStyle: "bangs",
    accessory: "sunglasses",
    accessoryColor: "#22d3ee",
    shirtColor: "#18181b",
    expression: "grin",
  },
  {
    id: "av-14",
    labelEs: "Salsero",
    labelEn: "Salsa Star",
    bg: "#eab308",
    bgRing: "#fef08a",
    skin: "#c68642",
    cheek: "#c76c52",
    hairColor: "#1c1917",
    hairStyle: "swept",
    accessory: "none",
    accessoryColor: "#ffffff",
    shirtColor: "#dc2626",
    expression: "grin",
    facialHair: "mustache",
  },
  {
    id: "av-15",
    labelEs: "Chill Soul",
    labelEn: "Chill Soul",
    bg: "#d946ef",
    bgRing: "#f5d0fe",
    skin: "#5c3317",
    cheek: "#87473c",
    hairColor: "#141214",
    hairStyle: "curly",
    accessory: "headphones",
    accessoryColor: "#38bdf8",
    shirtColor: "#f59e0b",
    expression: "happy",
  },
  {
    id: "av-16",
    labelEs: "Retro Jazz",
    labelEn: "Retro Jazz",
    bg: "#fb7185",
    bgRing: "#ffe4e6",
    skin: "#e0ac69",
    cheek: "#d67f68",
    hairColor: "#d97706",
    hairStyle: "bob",
    accessory: "roundGlasses",
    accessoryColor: "#18181b",
    shirtColor: "#047857",
    expression: "wink",
  },
  {
    id: "av-17",
    labelEs: "Energía",
    labelEn: "High Energy",
    bg: "#22c55e",
    bgRing: "#bbf7d0",
    skin: "#f3c6a5",
    cheek: "#ee8c8c",
    hairColor: "#2563eb",
    hairStyle: "spiky",
    accessory: "headsetMic",
    accessoryColor: "#0f172a",
    shirtColor: "#9333ea",
    expression: "singing",
  },
  {
    id: "av-18",
    labelEs: "Cumbia Flow",
    labelEn: "Cumbia Flow",
    bg: "#f472b6",
    bgRing: "#fce7f3",
    skin: "#b87a4b",
    cheek: "#bd6752",
    hairColor: "#291d18",
    hairStyle: "longWaves",
    accessory: "headband",
    accessoryColor: "#facc15",
    shirtColor: "#0d9488",
    expression: "happy",
  },
  {
    id: "av-19",
    labelEs: "Noche VIP",
    labelEn: "VIP Night",
    bg: "#4f46e5",
    bgRing: "#c7d2fe",
    skin: "#754728",
    cheek: "#995343",
    hairColor: "#111827",
    hairStyle: "buzz",
    accessory: "sunglasses",
    accessoryColor: "#f43f5e",
    shirtColor: "#f59e0b",
    expression: "smile",
    facialHair: "goatee",
  },
  {
    id: "av-20",
    labelEs: "Solista",
    labelEn: "Soloist",
    bg: "#fb923c",
    bgRing: "#ffedd5",
    skin: "#f6d2b6",
    cheek: "#ef8d8d",
    hairColor: "#581c87",
    hairStyle: "bangs",
    accessory: "beanie",
    accessoryColor: "#10b981",
    shirtColor: "#1e1b4b",
    expression: "grin",
  },
] as const;

const AVATAR_MAP = new Map<string, AvatarPreset>(
  AVATAR_PRESETS.map((preset) => [preset.id, preset])
);

export function isValidAvatarId(id: string | null | undefined): id is string {
  if (!id) return false;
  return AVATAR_MAP.has(id);
}

export function getAvatarById(id: string | null | undefined): AvatarPreset | null {
  if (!id) return null;
  return AVATAR_MAP.get(id) ?? null;
}

/**
 * Deterministic fallback avatar based on singer name so skipped picks or older rows
 * always show a lively consistent avatar.
 */
export function getDefaultAvatarForName(name: string | null | undefined): AvatarPreset {
  const clean = (name ?? "").trim().toLowerCase();
  if (!clean) return AVATAR_PRESETS[0];
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PRESETS[hash % AVATAR_PRESETS.length];
}

export function resolveAvatar(
  avatarId: string | null | undefined,
  fallbackName?: string | null
): AvatarPreset {
  return getAvatarById(avatarId) ?? getDefaultAvatarForName(fallbackName);
}

export function getRandomAvatarId(excludeId?: string | null): string {
  const pool = excludeId
    ? AVATAR_PRESETS.filter((preset) => preset.id !== excludeId)
    : AVATAR_PRESETS;
  const index = Math.floor(Math.random() * pool.length);
  return pool[index]?.id ?? AVATAR_PRESETS[0].id;
}
