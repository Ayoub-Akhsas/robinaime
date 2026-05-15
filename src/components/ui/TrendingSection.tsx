"use client";

import React, { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import type { EmblaCarouselType } from "embla-carousel";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import SkeletonCard from "./SkeletonCard";
import { cn } from "@/lib/utils";
import type { Anime } from "@/lib/api";
import AnimeRatingPill from "@/components/ui/AnimeRatingPill";

interface TrendingSectionProps {
  animes: Array<Partial<Anime> & { slug: string }>;
  isLoading?: boolean;
  /** Tailwind classes applied to the outer wrapper — used by the home page
   *  to negative-margin this rail up over the hero. */
  className?: string;
  /** Optional section heading (Arabic). */
  title?: string;
  /** Live Jikan score by slug (from `useJikanRatings`). */
  getScore?: (slug: string) => number | null;
  /** True while this slug’s batch row has not been merged yet. */
  isScorePending?: (slug: string) => boolean;
}

export default function TrendingSection({
  animes,
  isLoading = false,
  className,
  title,
  getScore,
  isScorePending,
}: TrendingSectionProps) {
  const heading = title ?? "الرائج الآن";
  const isRtl = true;

  const [emblaRef, emblaApi] = useEmblaCarousel({
    direction: isRtl ? "rtl" : "ltr",
    align:     "start",
    loop:      false,
    skipSnaps: false,
    dragFree:  true,
  });

  const [prevDisabled, setPrevDisabled] = useState(true);
  const [nextDisabled, setNextDisabled] = useState(true);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  const onSelect = useCallback((api: EmblaCarouselType) => {
    setPrevDisabled(!api.canScrollPrev());
    setNextDisabled(!api.canScrollNext());
  }, []);

  useEffect(() => {
    if (!emblaApi) return;
    const id = requestAnimationFrame(() => onSelect(emblaApi));
    emblaApi.on("reInit", onSelect);
    emblaApi.on("select", onSelect);
    return () => cancelAnimationFrame(id);
  }, [emblaApi, onSelect]);

  return (
    <section className={cn("relative z-20 font-cairo group/section", className)}>
      <div className="container mx-auto px-4 md:px-8">
        {/* Transparent rail — cards float directly over the hero gradient */}
        <div className="relative px-1 md:px-2 py-6">
          <div className="flex items-end justify-between mb-5">
            <h2 className="text-xl md:text-2xl font-black text-white tracking-tight">
              {heading}
            </h2>
          </div>

          <div className="relative">
            <div className="overflow-hidden" ref={emblaRef}>
              <div className="flex -ml-3 md:-ml-4">
                {isLoading
                  ? [...Array(8)].map((_, i) => (
                      <div
                        key={i}
                        className="flex-[0_0_45%] sm:flex-[0_0_28%] md:flex-[0_0_22%] lg:flex-[0_0_16%] pl-3 md:pl-4"
                      >
                        <SkeletonCard />
                      </div>
                    ))
                  : animes.map((anime, i) => {
                      const titleEn = anime.name_en || anime.name || "Unknown";
                      const year    = anime.year || "";
                      const genre   = Array.isArray(anime.genres) && anime.genres.length > 0
                                    ? (anime.genres[0]!.startsWith("#") ? "" : anime.genres[0])
                                    : "";
                      const subtitle = [year, genre].filter(Boolean).join(", ");
                      const image = anime.image
                                  || anime.cover
                                  || "https://placehold.co/300x450/18181b/3f3f46?text=No+Image";

                      const slug = anime.slug;
                      const live = getScore ? getScore(slug) : null;
                      const pending = !!isScorePending?.(slug);

                      return (
                        <div
                          key={anime.id ?? anime.slug ?? i}
                          className="flex-[0_0_45%] sm:flex-[0_0_28%] md:flex-[0_0_22%] lg:flex-[0_0_16%] pl-3 md:pl-4"
                        >
                          <Link
                            href={`/anime/${slug}`}
                            className="group block"
                          >
                            <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-zinc-900 border border-white/5 group-hover:border-white/20 transition-all duration-300 shadow-md">
                              <div className="absolute top-2 end-2 z-20">
                                <AnimeRatingPill score={live} pending={pending} />
                              </div>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={image}
                                alt={titleEn}
                                loading="lazy"
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                              />
                              {/* Title overlay anchored to bottom */}
                              <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/95 via-black/40 to-transparent">
                                <h3 className="text-white font-bold text-[13px] leading-snug line-clamp-1">
                                  {titleEn}
                                </h3>
                                {subtitle && (
                                  <p className="text-zinc-400 text-[11px] mt-0.5 line-clamp-1">
                                    {subtitle}
                                  </p>
                                )}
                              </div>
                            </div>
                          </Link>
                        </div>
                      );
                    })}
              </div>
            </div>

            {/* Carousel arrows — appear on hover, hidden when at the edge */}
            {!isLoading && (
              <>
                <button
                  onClick={isRtl ? scrollNext : scrollPrev}
                  disabled={isRtl ? nextDisabled : prevDisabled}
                  className={cn(
                    "absolute top-1/2 -translate-y-1/2 z-30 w-9 h-9 flex items-center justify-center rounded-full bg-zinc-900/95 border border-white/10 text-white opacity-0 group-hover/section:opacity-100 disabled:opacity-0 hover:bg-white hover:text-black transition-all shadow-lg",
                    isRtl ? "-right-2 md:-right-4" : "-left-2 md:-left-4"
                  )}
                  aria-label="Previous"
                >
                  {isRtl ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
                </button>
                <button
                  onClick={isRtl ? scrollPrev : scrollNext}
                  disabled={isRtl ? prevDisabled : nextDisabled}
                  className={cn(
                    "absolute top-1/2 -translate-y-1/2 z-30 w-9 h-9 flex items-center justify-center rounded-full bg-zinc-900/95 border border-white/10 text-white opacity-0 group-hover/section:opacity-100 disabled:opacity-0 hover:bg-white hover:text-black transition-all shadow-lg",
                    isRtl ? "-left-2 md:-left-4" : "-right-2 md:-right-4"
                  )}
                  aria-label="Next"
                >
                  {isRtl ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
