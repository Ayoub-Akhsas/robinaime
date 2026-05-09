import Navbar from "@/components/layout/Navbar";
import WatchClient from "@/app/[locale]/anime/[slug]/watch/[episodeNumber]/WatchClient";
import { notFound } from "next/navigation";
import { getAnimeBySlug } from "@/lib/api";

export const dynamic = "force-static";

export default async function AnimeWatchPage({
  params,
}: {
  params: Promise<{ slug: string; episodeNumber: string }>;
}) {
  const { slug, episodeNumber } = await params;

  const anime = getAnimeBySlug(slug);
  if (!anime) notFound();

  if (!anime.episodes || anime.episodes.length === 0) {
    // No episode data yet (legacy-converted catalog). Render a friendly message
    // instead of 404'ing, so the user knows the route exists once a real fetch
    // populates servers.
    return (
      <main className="min-h-screen pb-20 bg-[#09090b]">
        <Navbar />
        <div className="container mx-auto px-4 md:px-8 mt-32 text-center space-y-4">
          <h1 className="text-2xl font-black text-white">{anime.name_en || anime.name}</h1>
          <p className="text-zinc-500">
            بيانات الحلقات غير متوفرة بعد. يرجى تشغيل scripts/fetch-full-catalog.mjs لتحميل سيرفرات المشاهدة.
          </p>
        </div>
      </main>
    );
  }

  const episode = anime.episodes.find(ep => String(ep.number) === String(episodeNumber));
  if (!episode) notFound();

  return (
    <main className="min-h-screen pb-20 bg-[#09090b]">
      <Navbar />
      <div className="container mx-auto px-4 md:px-8 mt-28">
        <WatchClient
          initialEpisode={episode}
          allEpisodes={anime.episodes}
          animeSlug={slug}
          animeTitle={anime.name_ar || anime.name_en || anime.name}
        />
      </div>
    </main>
  );
}
