import type { QueueItem } from "@/lib/database.types";
import { isValidAvatarId } from "@/lib/avatars";

const AVATAR_SEP = "\u2063";
const PACKED_SUFFIX_RE = /\u2063(av-\d{2})$/;

/**
 * Empaqueta el avatarId en requested_by solo cuando la BD aún no tiene la columna
 * nativa queue_items.avatar_id (compatibilidad hacia atrás con esquema v1).
 */
export function packRequesterWithAvatar(
  name: string,
  avatarId: string | null | undefined
): string {
  const cleanName = stripPackedAvatar(name);
  if (!avatarId || !isValidAvatarId(avatarId)) {
    return cleanName;
  }
  return `${cleanName}${AVATAR_SEP}${avatarId}`;
}

export function stripPackedAvatar(rawRequestedBy: string | null | undefined): string {
  if (!rawRequestedBy) return "";
  return rawRequestedBy.replace(PACKED_SUFFIX_RE, "").trim();
}

export function unpackRequester(
  rawRequestedBy: string | null | undefined,
  rawAvatarId?: string | null
): { requested_by: string | null; avatar_id: string | null } {
  const raw = rawRequestedBy ?? null;
  const match = raw ? raw.match(PACKED_SUFFIX_RE) : null;
  const extractedAvatar = match && isValidAvatarId(match[1]) ? match[1] : null;
  const cleanName = raw ? raw.replace(PACKED_SUFFIX_RE, "").trim() || null : null;
  const finalAvatar =
    rawAvatarId && isValidAvatarId(rawAvatarId) ? rawAvatarId : extractedAvatar;

  return {
    requested_by: cleanName,
    avatar_id: finalAvatar,
  };
}

export function normalizeQueueItem(
  row: Omit<QueueItem, "avatar_id"> & { avatar_id?: string | null }
): QueueItem {
  const { requested_by, avatar_id } = unpackRequester(
    row.requested_by,
    row.avatar_id
  );
  return {
    ...row,
    requested_by,
    avatar_id,
  };
}
