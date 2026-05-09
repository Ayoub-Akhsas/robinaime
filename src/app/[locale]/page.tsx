import HeroBanner from "@/components/ui/HeroBanner";
import EpisodeCard from "@/components/ui/EpisodeCard";
import TrendingSection from "@/components/ui/TrendingSection";
import AnimeCard from "@/components/ui/AnimeCard";
import Navbar from "@/components/layout/Navbar";
import { Link } from "@/i18n/routing";
import { getTranslations } from "next-intl/server";
import { getTrendingAnimes, getTopAnimes, getLatestAnimes, type Anime, type Episode } from "@/lib/api";

// Pure local-data page; safe to fully prerender.
export const dynamic = "force-static";

// Build a "latest episodes" feed from the local catalog by walking each anime's
// episodes and taking the highest-numbered ones overall. Cheap on demand
// because it runs once at build time.
function buildLatestEpisodes(animes: Anime[], limit: number) {
  const out: { episode: Episode; anime: Anime }[] = [];
  for (const a of animes) {
    if (!a.episodes || a.episodes.length === 0) continue;
    // Latest episode = highest number, fall back to last in array.
    const last = [...a.episodes].sort((x, y) => (parseInt(y.number || "0") || 0) - (parseInt(x.number || "0") || 0))[0];
    if (last) out.push({ episode: last, anime: a });
  }
  // Sort by episode views (a rough proxy for "fresh and popular"); fall back
  // to anime view count for ties.
  return out
    .sort((p, q) => (q.episode.views || q.anime.views_count || 0) - (p.episode.views || p.anime.views_count || 0))
    .slice(0, limit);
}

export default async function Home() {
  const t = await getTranslations("Home");

  const trending = getTrendingAnimes(12);
  const featured: Anime | null = trending[0] ?? null;
  const trendingTail = trending.slice(1);

  // Best-rated rail. Excludes whatever is already on the trending rail so the
  // user doesn't see the same poster twice in a row.
  const trendingSlugs = new Set(trending.map(a => a.slug));
  const topAnimes = getTopAnimes(24).filter(a => !trendingSlugs.has(a.slug)).slice(0, 12);

  const latestEpisodes = buildLatestEpisodes(trending.length > 0 ? getLatestAnimes(200) : [], 18);
  // Fallback when episodes aren't available yet (e.g. legacy-converted data):
  // show the most recently fetched animes as cards.
  const fallbackAnimes = latestEpisodes.length === 0 ? getLatestAnimes(18) : [];

  return (
    <main className="min-h-screen pb-20">
      <Navbar />

      <HeroBanner featured={featured} />

      {/* Negative margin docks the trending rail visually onto the bottom of
          the hero — matches the reference design where the cards panel sits
          on top of the hero's bottom edge. */}
      <TrendingSection animes={trendingTail} className="-mt-44 md:-mt-52" />

      {/* Top-rated rail — same compact-card layout, sits in normal flow below
          the docked trending one. */}
      <TrendingSection animes={topAnimes} className="mt-12" title={t("topTitle")} />

      <div className="container mx-auto px-4 md:px-8 mt-20 space-y-20">
        <section className="font-cairo">
          <div className="flex items-end justify-between mb-10">
            <div className="flex flex-col">
              <h2 className="text-xl md:text-2xl font-black text-white mb-2 tracking-tight">
                {t("latestTitle")}
              </h2>
              <div className="h-1.5 w-20 bg-primary rounded-full shadow-[0_0_15px_rgba(136,8,8,0.5)]" />
            </div>

            <Link
              href="/anime-list"
              className="px-6 py-2 bg-white/5 border border-white/10 rounded-xl text-sm font-bold text-zinc-400 hover:text-white hover:bg-white/10 transition-all duration-300"
            >
              {t("viewAll")}
            </Link>
          </div>

          {latestEpisodes.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6 md:gap-8">
              {latestEpisodes.map(({ episode, anime }, index) => (
                <EpisodeCard
                  key={`${anime.slug}-${episode.id ?? episode.number ?? index}`}
                  episode={episode}
                  anime={anime}
                  index={index}
                />
              ))}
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
