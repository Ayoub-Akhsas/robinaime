import type { Anime } from "@/lib/api";

export type AnimeMovieListEntry = Pick<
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
>;

const MOVIE_TYPE = /^movie(s)?$/i;
const MOVIE_GENRE = /movie|فيلم|film|أفلام/i;

/** Catalog rows that are feature films (type Movie) or tagged with movie-related genres. */
export function isAnimeMovie(anime: Anime): boolean {
  const t = String(anime.type ?? "").trim();
  if (MOVIE_TYPE.test(t)) return true;
  return (anime.genres ?? []).some((g) => MOVIE_GENRE.test(String(g)));
}

export function animeToMovieListEntry(anime: Anime): AnimeMovieListEntry {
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
  };
}

/** Unique genre labels from the movie subset, sorted for stable chip order. */
export function collectMovieGenres(movies: AnimeMovieListEntry[]): string[] {
  const set = new Set<string>();
  for (const m of movies) {
    for (const g of m.genres ?? []) {
      const s = String(g).trim();
      if (s) set.add(s);
    }
  }
  return [...set].sort((a, b) => a.localeCompare(b, "ar", { sensitivity: "base" }));
}
