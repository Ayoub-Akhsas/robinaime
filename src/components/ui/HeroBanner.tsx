"use client";

import { useCallback, useEffect, useState } from "react";
import { Play, Bookmark } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getEpisodeDisplayNumber, watchPageUrl, type Anime } from "@/lib/api";
import AnimeStarRating from "@/components/ui/AnimeStarRating";
import { cn } from "@/lib/utils";

const ROTATE_MS = 5000;
const HERO_PLACEHOLDER =
  "https://placehold.co/1920x1080/18181b/3f3f46?text=Featured+Anime";

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

/** First non-empty http(s) URL from candidates. */
function pickImageUrl(...candidates: (string | undefined | null)[]): string | null {
  for (const value of candidates) {
    const trimmed = (value ?? "").trim();
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      return trimmed;
    }
  }
  return null;
}

/**
 * Hero wallpaper from catalog fields (see `scripts/fetch-full-catalog.mjs`):
 * - `cover` — banner/background (`meta.cover`, `background`, `anime_cover`)
 * - `image` — poster (`meta.poster`, `anime_poster`)
 */
function heroWallpaper(anime: Anime): string {
  const firstEp = anime.episodes?.[0];
  return (
    pickImageUrl(
      anime.cover,
      anime.image,
      firstEp?.screenshot,
      firstEp?.thumbnail,
    ) ?? HERO_PLACEHOLDER
  );
}

function isExternalImageUrl(src: string): boolean {
  return src.startsWith("http://") || src.startsWith("https://");
}

interface HeroBannerProps {
  slides: Anime[];
  getScore?: (slug: string) => number | null;
  isScorePending?: (slug: string) => boolean;
}

export default function HeroBanner({ slides, getScore, isScorePending }: HeroBannerProps) {
  const [index, setIndex] = useState(0);
  const count = slides.length;

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setIndex((i) => (i + 1) % count);
  }, [count]);

  useEffect(() => {
    if (count <= 1) return;
    const id = window.setInterval(goNext, ROTATE_MS);
    return () => window.clearInterval(id);
  }, [count, goNext]);

  useEffect(() => {
    setIndex(0);
  }, [slides]);

  if (count === 0) {
    return (
      <div className="flex h-[80vh] min-h-[600px] w-full items-center justify-center bg-zinc-900 animate-shimmer">
        <span className="font-medium text-zinc-500">جاري تحميل الواجهة...</span>
      </div>
    );
  }

  const current = slides[index]!;
  const title = current.name_en || current.name;
  const slug = current.slug;
  const firstEpRow = current.episodes?.[0];
  const firstEpNum = firstEpRow ? getEpisodeDisplayNumber(firstEpRow, 0) : null;
  const playHref = firstEpNum ? watchPageUrl(slug, firstEpNum) : `/anime/${slug}`;
  const detailsHref = `/anime/${slug}`;
  const description =
    stripHtml(current.description || "").slice(0, 220) ||
    `شاهد أحدث الحلقات من «${title}» بجودة عالية وتجربة بث سلسة.`;
  const score = getScore?.(slug) ?? null;
  const pending = isScorePending?.(slug) ?? false;

  return (
    <section className="relative h-[85vh] min-h-[640px] max-h-[880px] w-full overflow-hidden">
      {/* All wallpapers stay mounted — CSS crossfade only */}
      <div className="absolute inset-0 z-0" aria-hidden>
        {slides.map((slide, i) => {
          const src = heroWallpaper(slide);

          if (i === index) {
            // TODO: remove after verifying hero URLs in production
            console.log("Hero Image Src:", slide.cover, "| poster:", slide.image, "| resolved:", src);
          }

          return (
          <div
            key={slide.slug}
            className={cn(
              "absolute inset-0 transition-opacity duration-700 ease-in-out",
              i === index ? "opacity-100" : "opacity-0 pointer-events-none",
            )}
          >
            <div className="absolute inset-0 relative h-full w-full">
              <Image
                src={src}
                alt=""
                fill
                sizes="100vw"
                quality={75}
                priority={i === 0}
                fetchPriority={i === 0 ? "high" : "auto"}
                loading={i === 0 ? "eager" : "lazy"}
                unoptimized={isExternalImageUrl(src)}
                className="object-cover object-center"
              />
              </div>
            </div>
          );
        })}
      </div>

      {/* Gradient overlays above wallpapers, below content */}
      <div className="pointer-events-none absolute inset-0 z-[1]">
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090b] via-[#09090b]/85 via-30% to-transparent rtl:bg-gradient-to-l" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#880808]/35 via-transparent to-transparent rtl:bg-gradient-to-l" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/40 to-transparent" />
        <div className="absolute -bottom-40 start-[-10%] h-[600px] w-[600px] rounded-full bg-[#880808]/25 blur-[120px]" />
      </div>

      <div className="container relative z-10 mx-auto flex h-full flex-col justify-center px-4 pb-44 pt-16 md:px-8 md:pb-52 md:pt-20">
        <div className="flex max-w-lg flex-col items-start gap-3.5 text-start">
          <h1 className="w-full text-4xl font-black leading-[0.95] tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)] md:text-5xl lg:text-6xl">
            {title}
          </h1>

          <AnimeStarRating score={score} pending={pending} className="w-fit scale-95" />

          <p className="line-clamp-3 w-full max-w-md text-sm leading-relaxed text-zinc-300 md:text-base">
            {description}
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Link
              href={playHref}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-white shadow-[0_0_25px_rgba(136,8,8,0.45)] transition-all hover:scale-[1.03] hover:bg-primary-400 md:text-sm"
            >
              <Play className="h-4 w-4 fill-white" />
              ابدأ المشاهدة
            </Link>
            <Link
              href={detailsHref}
              className="inline-flex items-center gap-2 rounded-full border-2 border-primary bg-transparent px-5 py-2.5 text-xs font-bold text-primary transition-all hover:scale-[1.03] hover:bg-primary/10 hover:shadow-[0_0_25px_rgba(136,8,8,0.5)] md:text-sm"
            >
              <Bookmark className="h-4 w-4" />
              التفاصيل
            </Link>
          </div>
        </div>

        {count > 1 ? (
          <div className="absolute bottom-36 start-4 z-10 flex items-center gap-2 md:bottom-40 md:start-8">
            {slides.map((s, i) => (
              <button
                key={s.slug}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`الشريحة ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  i === index
                    ? "w-8 bg-primary shadow-[0_0_12px_rgba(136,8,8,0.6)]"
                    : "w-1.5 bg-white/30 hover:bg-white/50",
                )}
              />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
