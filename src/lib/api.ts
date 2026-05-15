/**
 * Local catalog: `src/data/animes.json` (built by `scripts/fetch-full-catalog.mjs`).
 * All accessors are sync; no runtime network.
 */

import animesData from "@/data/animes.json";

export interface Server {
  name: string;
  url: string;
}

export interface Episode {
  id: number;
  number: string | null;
  /** Alternate key in some JSON exports; treated like `number` when set. */
  episode_number?: string | number | null;
  title: string;
  servers: Server[];
  screenshot: string;
  /** Optional alternate image key from some exports. */
  thumbnail?: string;
  views: number;
  video_type?: string;
  /** WordPress-style dates when present on shaped JSON. */
  date?: string;
  modified?: string;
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
  status: string;
  type: string;
  year: string;
  season: string;
  rating: number;
  views_count: number;
  genres: string[];
  episode_count: number;
  episodes: Episode[];
  broadcast_day: string | null;
  duration: string;
  source: string;
  alphabet_en: string;
  alphabet_ar: string;
  mal_page: string;
  trailer: string;
  raw: Record<string, unknown>;
  enriched: boolean;
  fetched_at: string;
}

const ALL: Anime[] = (animesData as unknown as Anime[]) ?? [];

const BY_SLUG = new Map<string, Anime>();
for (const a of ALL) {
  if (a?.slug) BY_SLUG.set(a.slug, a);
}

export function getAllAnimes(): Anime[] {
  return ALL;
}

export function getAnimeBySlug(slug: string): Anime | null {
  return BY_SLUG.get(slug) ?? null;
}

/** Stable episode label for URLs and UI (matches EpisodesList / fetcher). */
export function getEpisodeDisplayNumber(ep: Episode, index: number): string {
  const raw = ep.number ?? ep.episode_number;
  if (raw !== null && raw !== undefined && String(raw).trim() !== "") {
    return String(raw).trim();
  }
  return String(index + 1);
}

export function getEpisodeByNumber(slug: string, episodeNumber: string): Episode | null {
  const anime = BY_SLUG.get(slug);
  if (!anime?.episodes?.length) return null;
  const target = decodeURIComponent(episodeNumber).trim();
  const i = anime.episodes.findIndex((e, idx) => getEpisodeDisplayNumber(e, idx) === target);
  if (i === -1) return null;
  return anime.episodes[i] ?? null;
}

/** Canonical watch URL: `/watch/{slug}?ep={displayNumber}` */
export function watchPageUrl(slug: string, episodeDisplay: string): string {
  return `/watch/${encodeURIComponent(slug)}?ep=${encodeURIComponent(episodeDisplay)}`;
}

export function getTrendingAnimes(limit = 12): Anime[] {
  return [...ALL]
    .sort((a, b) => (b.views_count || 0) - (a.views_count || 0))
    .slice(0, limit);
}

export function getTopAnimes(limit = 12): Anime[] {
  return [...ALL].sort((a, b) => {
    const rA = a.rating || 0;
    const rB = b.rating || 0;
    if (rB !== rA) return rB - rA;
    return (b.views_count || 0) - (a.views_count || 0);
  }).slice(0, limit);
}

export function getLatestAnimes(limit = 18): Anime[] {
  return [...ALL]
    .sort((a, b) => (b.fetched_at || "").localeCompare(a.fetched_at || ""))
    .slice(0, limit);
}

/** Most recently added to the catalog (by `fetched_at`). */
export function getRecentlyAddedAnimes(limit = 5): Anime[] {
  return getLatestAnimes(limit);
}

export function getAnimesByBroadcastDay(day: string): Anime[] {
  const target = day.toLowerCase().trim();
  return ALL.filter((a) => (a.broadcast_day || "").toLowerCase().trim() === target);
}

/** Per-anime “latest” = highest episode number; list sorted by episode views. */
export function getLatestEpisodeFeed(animes: Anime[], limit = 18): { episode: Episode; anime: Anime }[] {
  const rows: { episode: Episode; anime: Anime }[] = [];
  for (const anime of animes) {
    if (!anime.episodes?.length) continue;
    const last = [...anime.episodes].sort(
      (x, y) => (parseInt(String(y.number || "0"), 10) || 0) - (parseInt(String(x.number || "0"), 10) || 0)
    )[0];
    if (last) rows.push({ episode: last, anime });
  }
  return rows
    .sort(
      (p, q) =>
        (q.episode.views || q.anime.views_count || 0) - (p.episode.views || p.anime.views_count || 0)
    )
    .slice(0, limit);
}
