"use client";

import { useMemo } from "react";
import HeroBanner from "@/components/ui/HeroBanner";
import EpisodeCard from "@/components/ui/EpisodeCard";
import TrendingSection from "@/components/ui/TrendingSection";
import AnimeCard from "@/components/ui/AnimeCard";
import Link from "next/link";
import type { Anime, Episode } from "@/lib/api";
import { useJikanRatings } from "@/hooks/useJikanRatings";
import type { JikanRatingItem } from "@/lib/jikanRatingItem";

interface ClientHomeWithRatingsProps {
  featured: Anime | null;
  trendingTail: Anime[];
  topAnimes: Anime[];
  latestEpisodes: { episode: Episode; anime: Anime }[];
  fallbackAnimes: Anime[];
}

function toJikanItem(a: Pick<Anime, "slug" | "mal_page" | "name_en" | "name" | "name_ar">): JikanRatingItem {
  return {
    slug: a.slug,
    mal_page: a.mal_page,
    name_en: a.name_en,
    name: a.name,
    name_ar: a.name_ar,
  };
}

export default function ClientHomeWithRatings({
  featured,
  trendingTail,
  topAnimes,
  latestEpisodes,
  fallbackAnimes,
}: ClientHomeWithRatingsProps) {
  const jikanItems = useMemo(() => {
    const map = new Map<string, JikanRatingItem>();
    if (featured) map.set(featured.slug, toJikanItem(featured));
    for (const a of trendingTail) map.set(a.slug, toJikanItem(a));
    for (const a of topAnimes) map.set(a.slug, toJikanItem(a));
    for (const { anime } of latestEpisodes) map.set(anime.slug, toJikanItem(anime));
    for (const a of fallbackAnimes) map.set(a.slug, toJikanItem(a));
    return [...map.values()];
  }, [featured, trendingTail, topAnimes, latestEpisodes, fallbackAnimes]);

  const { getScore, isScorePending } = useJikanRatings(jikanItems, true);

  return (
    <>
      <HeroBanner
        featured={featured}
        displayRating={featured ? getScore(featured.slug) : null}
        ratingPending={!!featured && isScorePending(featured.slug)}
      />

      <TrendingSection
        animes={trendingTail}
        className="-mt-44 md:-mt-52"
        title="الرائج الآن"
        getScore={getScore}
        isScorePending={isScorePending}
      />

      <TrendingSection
        animes={topAnimes}
        className="mt-12"
        title="أفضل الأنميات"
        getScore={getScore}
        isScorePending={isScorePending}
      />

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
                const displayRating = getScore(anime.slug);
                const ratingPending = isScorePending(anime.slug);
                return (
                  <EpisodeCard
                    key={`${anime.slug}-${episode.id ?? episode.number ?? index}`}
                    episode={episode}
                    anime={anime}
                    index={epIdx >= 0 ? epIdx : 0}
                    displayRating={displayRating}
                    ratingPending={ratingPending}
                  />
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6 md:gap-8">
              {fallbackAnimes.map((a, i) => (
                <AnimeCard
                  key={a.id}
                  anime={a}
                  index={i}
                  displayRating={getScore(a.slug)}
                  ratingPending={isScorePending(a.slug)}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
