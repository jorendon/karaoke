"use client";

import { resolveAvatar, type AvatarPreset } from "@/lib/avatars";

type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

const SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: "h-6 w-6",
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-12 w-12",
  xl: "h-16 w-16",
};

interface GuestAvatarProps {
  avatarId?: string | null;
  name?: string | null;
  size?: AvatarSize;
  className?: string;
}

function HairBack({ preset }: { preset: AvatarPreset }) {
  const { hairStyle, hairColor } = preset;
  if (hairStyle === "afro") {
    return (
      <g fill={hairColor}>
        <circle cx="50" cy="40" r="28" />
        <circle cx="28" cy="44" r="13" />
        <circle cx="72" cy="44" r="13" />
        <circle cx="34" cy="24" r="13" />
        <circle cx="66" cy="24" r="13" />
      </g>
    );
  }
  if (hairStyle === "longWaves") {
    return (
      <path
        d="M23 48 C20 66, 22 82, 30 92 L70 92 C78 82, 80 66, 77 48 C76 24, 66 15, 50 15 C34 15, 24 24, 23 48 Z"
        fill={hairColor}
      />
    );
  }
  if (hairStyle === "bob") {
    return (
      <path
        d="M24 46 C22 62, 24 72, 32 76 L68 76 C76 72, 78 62, 76 46 C75 24, 65 16, 50 16 C35 16, 25 24, 24 46 Z"
        fill={hairColor}
      />
    );
  }
  if (hairStyle === "twinPuffs") {
    return (
      <g fill={hairColor}>
        <circle cx="24" cy="28" r="13" />
        <circle cx="76" cy="28" r="13" />
        <circle cx="50" cy="40" r="22" />
      </g>
    );
  }
  if (hairStyle === "bun") {
    return (
      <g fill={hairColor}>
        <circle cx="50" cy="17" r="11" />
        <circle cx="50" cy="40" r="22" />
      </g>
    );
  }
  if (hairStyle === "curly") {
    return (
      <g fill={hairColor}>
        <circle cx="30" cy="34" r="11" />
        <circle cx="70" cy="34" r="11" />
        <circle cx="38" cy="22" r="11" />
        <circle cx="50" cy="20" r="12" />
        <circle cx="62" cy="22" r="11" />
        <circle cx="27" cy="48" r="8" />
        <circle cx="73" cy="48" r="8" />
      </g>
    );
  }
  if (hairStyle === "bangs") {
    return (
      <path
        d="M25 48 C24 66, 26 76, 33 82 L67 82 C74 76, 76 66, 75 48 C74 24, 65 16, 50 16 C35 16, 26 24, 25 48 Z"
        fill={hairColor}
      />
    );
  }
  return null;
}

function HairFront({ preset }: { preset: AvatarPreset }) {
  const { hairStyle, hairColor } = preset;

  switch (hairStyle) {
    case "spiky":
      return (
        <path
          d="M27 44 L24 27 L36 33 L41 14 L51 28 L61 13 L65 32 L76 25 L73 44 C68 33, 60 30, 50 30 C40 30, 32 33, 27 44 Z"
          fill={hairColor}
        />
      );
    case "mohawk":
      return (
        <path
          d="M42 36 L40 16 L47 21 L50 8 L54 21 L60 16 L58 36 C54 33, 46 33, 42 36 Z"
          fill={hairColor}
        />
      );
    case "buzz":
      return (
        <path
          d="M28 44 C28 28, 37 21, 50 21 C63 21, 72 28, 72 44 C68 34, 60 31, 50 31 C40 31, 32 34, 28 44 Z"
          fill={hairColor}
        />
      );
    case "sidePart":
      return (
        <path
          d="M27 47 C26 28, 36 18, 52 18 C66 18, 74 28, 73 46 C69 36, 61 32, 46 33 C39 34, 32 38, 27 47 Z"
          fill={hairColor}
        />
      );
    case "swept":
      return (
        <path
          d="M27 45 C27 26, 39 17, 56 17 C69 17, 77 25, 75 37 C69 33, 59 31, 47 32 C38 33, 32 37, 27 45 Z"
          fill={hairColor}
        />
      );
    case "bangs":
      return (
        <path
          d="M28 44 C30 28, 39 22, 50 22 C61 22, 70 28, 72 44 L66 42 L62 36 L57 42 L50 36 L43 42 L38 36 L34 42 Z"
          fill={hairColor}
        />
      );
    case "longWaves":
    case "bob":
      return (
        <path
          d="M28 45 C30 30, 39 23, 50 23 C61 23, 70 30, 72 45 C65 36, 58 32, 48 33 C39 34, 33 38, 28 45 Z"
          fill={hairColor}
        />
      );
    case "bun":
    case "twinPuffs":
      return (
        <path
          d="M28 44 C30 28, 39 22, 50 22 C61 22, 70 28, 72 44 C64 35, 57 33, 50 33 C43 33, 36 35, 28 44 Z"
          fill={hairColor}
        />
      );
    case "afro":
    case "curly":
      return (
        <path
          d="M29 41 C34 33, 41 31, 50 31 C59 31, 66 33, 71 41 C65 35, 58 33, 50 33 C42 33, 35 35, 29 41 Z"
          fill={hairColor}
        />
      );
  }
}

function EyesAndMouth({ preset }: { preset: AvatarPreset }) {
  const { expression, facialHair, hairColor } = preset;

  return (
    <g>
      {/* Eyes */}
      {expression === "wink" ? (
        <>
          <circle cx="40" cy="51" r="2.8" fill="#18181b" />
          <circle cx="41" cy="50" r="0.9" fill="#ffffff" />
          <path
            d="M56 51 Q60 47.5 64 51"
            fill="none"
            stroke="#18181b"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </>
      ) : expression === "happy" ? (
        <>
          <path
            d="M36 51 Q40 47 44 51"
            fill="none"
            stroke="#18181b"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M56 51 Q60 47 64 51"
            fill="none"
            stroke="#18181b"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <circle cx="40" cy="51" r="2.8" fill="#18181b" />
          <circle cx="41" cy="50" r="0.9" fill="#ffffff" />
          <circle cx="60" cy="51" r="2.8" fill="#18181b" />
          <circle cx="61" cy="50" r="0.9" fill="#ffffff" />
        </>
      )}

      {/* Facial hair */}
      {facialHair === "mustache" && (
        <path
          d="M41 61 Q46 57.5 50 60 Q54 57.5 59 61 Q54 63 50 61.5 Q46 63 41 61 Z"
          fill={hairColor}
        />
      )}
      {facialHair === "goatee" && (
        <path
          d="M44 69 Q50 75 56 69 Q55 74 50 75 Q45 74 44 69 Z"
          fill={hairColor}
        />
      )}

      {/* Mouth */}
      {expression === "singing" ? (
        <g>
          <ellipse cx="50" cy="64" rx="5.2" ry="6.2" fill="#450a0a" />
          <ellipse cx="50" cy="67.2" rx="3.2" ry="2.2" fill="#fb7185" />
        </g>
      ) : expression === "grin" ? (
        <g>
          <path
            d="M41 61 Q50 71 59 61 Z"
            fill="#ffffff"
            stroke="#18181b"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </g>
      ) : (
        <path
          d="M42 62 Q50 69 58 62"
          fill="none"
          stroke="#18181b"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

function Accessory({ preset }: { preset: AvatarPreset }) {
  const { accessory, accessoryColor } = preset;

  switch (accessory) {
    case "roundGlasses":
      return (
        <g
          fill="none"
          stroke={accessoryColor}
          strokeWidth="2.4"
          strokeLinecap="round"
        >
          <circle cx="40" cy="51" r="7.5" fill="rgba(255,255,255,0.12)" />
          <circle cx="60" cy="51" r="7.5" fill="rgba(255,255,255,0.12)" />
          <line x1="47.5" y1="51" x2="52.5" y2="51" />
        </g>
      );
    case "sunglasses":
      return (
        <g>
          <rect
            x="30"
            y="45"
            width="17"
            height="11"
            rx="4"
            fill="#09090b"
            stroke={accessoryColor}
            strokeWidth="2"
          />
          <rect
            x="53"
            y="45"
            width="17"
            height="11"
            rx="4"
            fill="#09090b"
            stroke={accessoryColor}
            strokeWidth="2"
          />
          <line
            x1="47"
            y1="49"
            x2="53"
            y2="49"
            stroke={accessoryColor}
            strokeWidth="2.4"
          />
          <line
            x1="33"
            y1="48"
            x2="38"
            y2="48"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <line
            x1="56"
            y1="48"
            x2="61"
            y2="48"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </g>
      );
    case "headphones":
      return (
        <g>
          <path
            d="M24 50 C24 23, 76 23, 76 50"
            fill="none"
            stroke={accessoryColor}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <rect
            x="19"
            y="44"
            width="8"
            height="16"
            rx="4"
            fill={accessoryColor}
          />
          <rect
            x="73"
            y="44"
            width="8"
            height="16"
            rx="4"
            fill={accessoryColor}
          />
        </g>
      );
    case "headsetMic":
      return (
        <g>
          <rect
            x="21"
            y="46"
            width="6.5"
            height="12"
            rx="3"
            fill={accessoryColor}
          />
          <path
            d="M24 54 Q28 66 43 65"
            fill="none"
            stroke={accessoryColor}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="44" cy="65" r="2.8" fill="#f59e0b" />
        </g>
      );
    case "headband":
      return (
        <path
          d="M28 38 Q50 31 72 38"
          fill="none"
          stroke={accessoryColor}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      );
    case "beanie":
      return (
        <g>
          <path
            d="M26 39 C26 20, 74 20, 74 39 Z"
            fill={accessoryColor}
          />
          <rect
            x="24"
            y="34"
            width="52"
            height="7.5"
            rx="3.75"
            fill={accessoryColor}
            stroke="rgba(255,255,255,0.25)"
            strokeWidth="1.2"
          />
          <circle cx="50" cy="18" r="4.5" fill={accessoryColor} />
        </g>
      );
    case "beret":
      return (
        <g>
          <ellipse
            cx="52"
            cy="26"
            rx="24"
            ry="10"
            transform="rotate(-10 52 26)"
            fill={accessoryColor}
          />
          <line
            x1="50"
            y1="14"
            x2="51"
            y2="18"
            stroke={accessoryColor}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
      );
    case "cap":
      return (
        <g>
          <path d="M27 37 C28 21, 72 21, 73 37 Z" fill={accessoryColor} />
          <path
            d="M25 36 Q52 31 82 38 Q60 40 25 36 Z"
            fill={accessoryColor}
            stroke="rgba(0,0,0,0.2)"
            strokeWidth="1"
          />
        </g>
      );
    case "earrings":
      return (
        <g fill="none" stroke={accessoryColor} strokeWidth="2.2">
          <circle cx="26" cy="59" r="3.5" />
          <circle cx="74" cy="59" r="3.5" />
        </g>
      );
    case "bow":
      return (
        <g fill={accessoryColor}>
          <path d="M50 23 L40 17 L40 28 Z" />
          <path d="M50 23 L60 17 L60 28 Z" />
          <circle cx="50" cy="23" r="3.2" fill="#ffffff" />
        </g>
      );
    case "none":
      return null;
  }
}

export function GuestAvatar({
  avatarId,
  name,
  size = "md",
  className = "",
}: GuestAvatarProps) {
  const preset = resolveAvatar(avatarId, name);

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ring-2 ring-white/15 ${SIZE_CLASSES[size]} ${className}`}
      style={{ backgroundColor: preset.bg }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 100 100"
        className="h-full w-full"
        role="presentation"
        focusable="false"
      >
        {/* Subtle top highlight */}
        <circle cx="50" cy="50" r="50" fill={preset.bg} />
        <circle cx="32" cy="22" r="24" fill={preset.bgRing} opacity="0.22" />

        {/* Back hair layer */}
        <HairBack preset={preset} />

        {/* Shoulders / shirt */}
        <path
          d="M18 100 C20 80, 34 75, 50 75 C66 75, 80 80, 82 100 Z"
          fill={preset.shirtColor}
        />
        {/* Neck */}
        <rect x="43" y="68" width="14" height="12" rx="5" fill={preset.skin} />

        {/* Ears */}
        <circle cx="27" cy="52" r="5.2" fill={preset.skin} />
        <circle cx="73" cy="52" r="5.2" fill={preset.skin} />

        {/* Head */}
        <rect
          x="28"
          y="27"
          width="44"
          height="47"
          rx="21"
          fill={preset.skin}
        />

        {/* Cheeks */}
        <circle cx="35" cy="58" r="4" fill={preset.cheek} opacity="0.4" />
        <circle cx="65" cy="58" r="4" fill={preset.cheek} opacity="0.4" />

        {/* Face */}
        <EyesAndMouth preset={preset} />

        {/* Front hair layer */}
        <HairFront preset={preset} />

        {/* Accessories */}
        <Accessory preset={preset} />
      </svg>
    </span>
  );
}
