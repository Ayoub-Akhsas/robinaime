/** Minimal row for POST /api/jikan/ratings (catalog + live merge). */
export interface JikanRatingItem {
  slug: string;
  mal_page?: string;
  name_en?: string;
  name?: string;
  name_ar?: string;
  /** Ignored at runtime — scores come only from Jikan / jikan-ratings-cache.json. */
  rating?: number;
}

export function extractMalIdFromMalPage(malPage: string | undefined | null): string | null {
  const m = String(malPage || "").match(/myanimelist\.net\/anime\/(\d+)/i);
  return m?.[1] ?? null;
}
