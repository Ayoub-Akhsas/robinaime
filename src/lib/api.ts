/**
 * Local-data accessor. The site is 100 % driven by src/data/animes.json,
 * which is produced by `scripts/fetch-full-catalog.mjs`. There are no
 * runtime fetches anymore.
 *
 * The legacy fetcher functions (getLatestEpisodes, getAnimeDetails,
 * getAnimeEpisodes, searchAnimes, fetchAllAnime, getAnimeTotalCount,
 * getEpisodeDetails) have been removed.
 */

import animesData from "@/data/animes.json";

// ───────────────────────────────────────────────────────────────────────────
// Schema (must stay in sync with scripts/fetch-full-catalog.mjs::shapeAnime)
// ───────────────────────────────────────────────────────────────────────────

export interface Server {
  name: string;
  url: string;
}

export interface Episode {
  id: number;
  number: string | null;
  title: string;
  servers: Server[];
  screenshot: string;
  views: number;
  video_type?: string;
}

export interface Anime {
  id: number;
  slug: string;
  name: string;
  name_en: string;
  name_ar: string;
  description: string;
  image: string;
  cover: string;
  status: string;          // "Completed" | "Ongoing" | "Upcoming" | "Unknown"
  type: string;            // "TV" | "Movie" | "Special" | "OVA" | "ONA"
  year: string;
  season: string;
  rating: number;
  views_count: number;
  genres: string[];        // resolved Arabic names from the new fetcher;
                           // legacy-converted rows hold "#<term-id>" markers.
  episode_count: number;
  episodes: Episode[];
  broadcast_day: string | null;   // English day name ("Saturday") or null
  duration: string;
  source: string;          // adaptation source ("رواية خفيفة", etc.)
  alphabet_en: string;     // pre-bucketed A-Z letter
  alphabet_ar: string;     // pre-bucketed Arabic letter
  mal_page: string;
  trailer: string;
  raw: Record<string, unknown>;
  enriched: boolean;
  fetched_at: string;
}

// ───────────────────────────────────────────────────────────────────────────
// Indexes built once at module load.
// ───────────────────────────────────────────────────────────────────────────

const ALL: Anime[] = (animesData as unknown as Anime[]) ?? [];

const BY_SLUG = new Map<string, Anime>();
for (const a of ALL) if (a?.slug) BY_SLUG.set(a.slug, a);

// ───────────────────────────────────────────────────────────────────────────
// Public, synchronous accessors. None of these touch the network.
// ───────────────────────────────────────────────────────────────────────────

export function getAllAnimes(): Anime[] {
  return ALL;
}

export function getAnimeBySlug(slug: string): Anime | null {
  return BY_SLUG.get(slug) ?? null;
}

export function getEpisodeByNumber(slug: string, episodeNumber: string): Episode | null {
  const anime = BY_SLUG.get(slug);
  if (!anime) return null;
  return anime.episodes.find(ep => String(ep.number) === String(episodeNumber)) ?? null;
}

/** Top-N animes by view count. Used by Home and Trending. */
export function getTrendingAnimes(limit = 12): Anime[] {
  return [...ALL]
    .sort((a, b) => (b.views_count || 0) - (a.views_count || 0))
    .slice(0, limit);
}

/** Top-N best-rated animes. Falls back to view count as tiebreaker so
 *  legacy-converted rows (which often have rating = 0) still rank sensibly. */
export function getTopAnimes(limit = 12): Anime[] {
  return [...ALL]
    .sort((a, b) => {
      const rA = a.rating || 0;
      const rB = b.rating || 0;
      if (rB !== rA) return rB - rA;
      return (b.views_count || 0) - (a.views_count || 0);
    })
    .slice(0, limit);
}

/** Most-recently-fetched animes — closest local proxy for "Latest". */
export function getLatestAnimes(limit = 18): Anime[] {
  return [...ALL]
    .sort((a, b) => (b.fetched_at || '').localeCompare(a.fetched_at || ''))
    .slice(0, limit);
}

/** Animes scheduled to air on a given English day name (case-insensitive). */
export function getAnimesByBroadcastDay(day: string): Anime[] {
  const target = day.toLowerCase().trim();
  return ALL.filter(a => (a.broadcast_day || '').toLowerCase().trim() === target);
}
