"use client";

import { Shuffle } from "lucide-react";
import {
  AVATAR_PRESETS,
  getRandomAvatarId,
  resolveAvatar,
} from "@/lib/avatars";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { GuestAvatar } from "./GuestAvatar";

interface AvatarPickerProps {
  selectedId: string | null;
  fallbackName?: string;
  onSelect: (avatarId: string) => void;
}

export function AvatarPicker({
  selectedId,
  fallbackName,
  onSelect,
}: AvatarPickerProps) {
  const { locale, t } = useI18n();
  const activePreset = resolveAvatar(selectedId, fallbackName);

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <GuestAvatar
            avatarId={activePreset.id}
            name={fallbackName}
            size="sm"
          />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
              {t.guest.avatarLabel}
            </p>
            <p className="text-[11px] text-ink-muted">
              {locale === "en" ? activePreset.labelEn : activePreset.labelEs}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelect(getRandomAvatarId(activePreset.id))}
          className="btn-party inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-canvas px-2.5 py-1.5 text-xs font-semibold text-ink-secondary hover:border-stage/40 hover:text-ink"
        >
          <Shuffle className="h-3.5 w-3.5 text-stage" aria-hidden="true" />
          {t.guest.avatarRandomButton}
        </button>
      </div>

      <div
        role="radiogroup"
        aria-label={t.guest.avatarLabel}
        className="mt-2.5 grid max-h-44 grid-cols-5 gap-2 overflow-y-auto rounded-xl border border-white/10 bg-canvas/80 p-2.5 sm:grid-cols-10"
      >
        {AVATAR_PRESETS.map((preset) => {
          const isSelected = selectedId
            ? selectedId === preset.id
            : activePreset.id === preset.id;
          const label = locale === "en" ? preset.labelEn : preset.labelEs;

          return (
            <button
              key={preset.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={label}
              title={label}
              onClick={() => onSelect(preset.id)}
              className={`btn-party flex items-center justify-center rounded-xl p-1.5 transition-all ${
                isSelected
                  ? "bg-stage/20 ring-2 ring-stage"
                  : "bg-surface/70 hover:bg-elevated"
              }`}
            >
              <GuestAvatar avatarId={preset.id} size="md" />
            </button>
          );
        })}
      </div>

      {!selectedId && (
        <p className="mt-1.5 text-[11px] text-ink-muted">
          {t.guest.avatarAutoHint}
        </p>
      )}
    </div>
  );
}
