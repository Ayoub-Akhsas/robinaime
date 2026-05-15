import type { Anime } from "@/lib/api";
import { isAnimeMovie } from "@/lib/animeMoviesCatalog";

export type AnimeSeasonListEntry = Pick<
  Anime,
  | "id"
  | "slug"
  | "name"
  | "name_en"
  | "name_ar"
  | "image"
  | "rating"
  | "type"
  | "status"
  | "episode_count"
  | "genres"
  | "mal_page"
  | "year"
  | "views_count"
  | "fetched_at"
>;

const ONGOING_EN = /^ongoing$/i;
const ONGOING_AR = /^مستمر$/;

export function isOngoingStatus(status: string | undefined | null): boolean {
  const s = String(status ?? "").trim();
  if (!s) return false;
  if (ONGOING_EN.test(s) || ONGOING_AR.test(s)) return true;
  return s.toLowerCase().includes("ongoing");
}

export function parseAnimeYear(year: string | undefined | null): number | null {
  const n = parseInt(String(year ?? "").trim(), 10);
  return Number.isFinite(n) ? n : null;
}

/** TV-style rows that look “current season”: same calendar year, or marked ongoing (non-films). */
export function isHeuristicSeasonAnime(anime: Anime, calendarYear: number): boolean {
  if (isAnimeMovie(anime)) return false;
  const y = parseAnimeYear(anime.year);
  if (y === calendarYear) return true;
  return isOngoingStatus(anime.status);
}

export function animeToSeasonListEntry(anime: Anime): AnimeSeasonListEntry {
  return {
    id: anime.id,
    slug: anime.slug,
    name: anime.name,
    name_en: anime.name_en,
    name_ar: anime.name_ar,
    image: anime.image,
    rating: 0,
    type: anime.type,
    status: anime.status,
    episode_count: anime.episode_count,
    genres: anime.genres ?? [],
    mal_page: anime.mal_page,
    year: anime.year,
    views_count: anime.views_count ?? 0,
    fetched_at: anime.fetched_at,
  };
}

export function sortSeasonByPopularity(a: AnimeSeasonListEntry, b: AnimeSeasonListEntry): number {
  const dv = (b.views_count ?? 0) - (a.views_count ?? 0);
  if (dv !== 0) return dv;
  return String(b.fetched_at ?? "").localeCompare(String(a.fetched_at ?? ""));
}

export function sortSeasonByLatestCatalog(a: AnimeSeasonListEntry, b: AnimeSeasonListEntry): number {
  const dt = String(b.fetched_at ?? "").localeCompare(String(a.fetched_at ?? ""));
  if (dt !== 0) return dt;
  return (b.views_count ?? 0) - (a.views_count ?? 0);
}

export function buildSeasonAnimeCatalog(animes: Anime[], calendarYear: number): AnimeSeasonListEntry[] {
  const rows = animes.filter((a) => isHeuristicSeasonAnime(a, calendarYear)).map(animeToSeasonListEntry);
  rows.sort(sortSeasonByPopularity);
  return rows;
}

export function collectSeasonGenres(entries: AnimeSeasonListEntry[]): string[] {
  const set = new Set<string>();
  for (const e of entries) {
    for (const g of e.genres ?? []) {
      const s = String(g).trim();
      if (s) set.add(s);
    }
  }
  return [...set].sort((a, b) => a.localeCompare(b, "ar", { sensitivity: "base" }));
}
