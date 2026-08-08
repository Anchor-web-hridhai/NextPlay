import { SUPABASE_URL } from "@/lib/supabase/config";

/**
 * Single public bucket for user media.
 *
 * Objects are keyed `<profile-id>/<uuid>.<ext>`, which is what the storage
 * policies key off — a user may only write under their own id prefix.
 */
export const MEDIA_BUCKET = "media";

export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  // Already-resolvable values pass through: an absolute URL, or a local
  // object/data URL used to preview a file before it is uploaded.
  if (/^(https?:|blob:|data:)/i.test(path)) return path;
  if (!SUPABASE_URL) return null;
  return `${SUPABASE_URL}/storage/v1/object/public/${MEDIA_BUCKET}/${path}`;
}
