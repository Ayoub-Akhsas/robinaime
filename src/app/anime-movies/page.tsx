import { getAllAnimes } from "@/lib/api";
import { animeToMovieListEntry, isAnimeMovie } from "@/lib/animeMoviesCatalog";
import AnimeMoviesClient from "./AnimeMoviesClient";

export const dynamic = "force-static";

export default function AnimeMoviesPage() {
  const movies = getAllAnimes().filter(isAnimeMovie).map(animeToMovieListEntry);
  return <AnimeMoviesClient movies={movies} />;
}
