import { getAllAnimes } from "@/lib/api";
import AnimeListClient from "./AnimeListClient";
import { animeToDirectoryEntry } from "@/lib/animeDirectoryFilter";

export const dynamic = "force-static";

export default function AnimeListPage() {
  const catalog = getAllAnimes().map(animeToDirectoryEntry);
  return <AnimeListClient catalog={catalog} />;
}
