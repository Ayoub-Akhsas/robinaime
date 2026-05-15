import ClientHomeWithRatings from "@/components/home/ClientHomeWithRatings";
import Navbar from "@/components/layout/Navbar";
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

      <ClientHomeWithRatings
        featured={featured}
        trendingTail={trendingTail}
        topAnimes={topAnimes}
        latestEpisodes={latestEpisodes}
        fallbackAnimes={fallbackAnimes}
      />
    </main>
  );
}
