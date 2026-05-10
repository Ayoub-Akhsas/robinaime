import HeroBanner from "@/components/ui/HeroBanner";
import EpisodeCard from "@/components/ui/EpisodeCard";
import TrendingSection from "@/components/ui/TrendingSection";
import AnimeCard from "@/components/ui/AnimeCard";
import Navbar from "@/components/layout/Navbar";
import Link from "next/link";
import {
  getTrendingAnimes,
  getTopAnimes,
  getLatestAnimes,
  getLatestEpisodeFeed,
} from "@/lib/api";

export const dynamic = "force-static";

export default async function Home() {
  const trending = getTrendingAnimes(12);
  const featured = trending[0] ?? null;
  const trendingTail = trending.slice(1);

  const trendingSlugs = new Set(trending.map((a) => a.slug));
  const topAnimes = getTopAnimes(24).filter((a) => !trendingSlugs.has(a.slug)).slice(0, 12);

  const latestEpisodes = getLatestEpisodeFeed(trending.length > 0 ? getLatestAnimes(200) : [], 18);
  const fallbackAnimes = latestEpisodes.length === 0 ? getLatestAnimes(18) : [];

  return (
    <main className="min-h-screen pb-20">
      <Navbar />

      <HeroBanner featured={featured} />

      <TrendingSection animes={trendingTail} className="-mt-44 md:-mt-52" title="الرائج الآن" />

      <TrendingSection animes={topAnimes} className="mt-12" title="أفضل الأنميات" />

      <div className="container mx-auto px-4 md:px-8 mt-20 space-y-20">
        <section className="font-cairo">
          <div className="flex items-end justify-between mb-10">
            <div className="flex flex-col">
              <h2 className="text-xl md:text-2xl font-black text-white mb-2 tracking-tight">آخر الحلقات</h2>
              <div className="h-1.5 w-20 bg-primary rounded-full shadow-[0_0_15px_rgba(136,8,8,0.5)]" />
            </div>

            <Link
              href="/anime-list"
              className="px-6 py-2 bg-white/5 border border-white/10 rounded-xl text-sm font-bold text-zinc-400 hover:text-white hover:bg-white/10 transition-all duration-300"
            >
              عرض الكل
            </Link>
          </div>

          {latestEpisodes.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6 md:gap-8">
              {latestEpisodes.map(({ episode, anime }, index) => {
                const epIdx = anime.episodes.findIndex((e) => e.id === episode.id);
                return (
                  <EpisodeCard
                    key={`${anime.slug}-${episode.id ?? episode.number ?? index}`}
                    episode={episode}
                    anime={anime}
                    index={epIdx >= 0 ? epIdx : 0}
                  />
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6 md:gap-8">
              {fallbackAnimes.map((a, i) => (
                <AnimeCard key={a.id} anime={a} index={i} />
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
