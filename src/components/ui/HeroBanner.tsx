"use client";

import { motion } from "framer-motion";
import { Play, Bookmark } from "lucide-react";
import Link from "next/link";
import { getEpisodeDisplayNumber, watchPageUrl, type Anime } from "@/lib/api";
import AnimeRatingPill from "@/components/ui/AnimeRatingPill";

interface HeroBannerProps {
  featured: Anime | null;
  /** Live Jikan score (optional). */
  displayRating?: number | null;
  ratingPending?: boolean;
}

export default function HeroBanner({ featured, displayRating, ratingPending }: HeroBannerProps) {
  if (!featured) {
    return (
      <div className="w-full h-[80vh] min-h-[600px] bg-zinc-900 animate-shimmer flex items-center justify-center">
        <span className="text-zinc-500 font-medium">جاري تحميل الواجهة...</span>
      </div>
    );
  }

  // Prefer cover, fall back to first episode screenshot, then poster.
  const bgImage = featured.cover
                || featured.episodes?.[0]?.screenshot
                || featured.image
                || "https://placehold.co/1920x1080/18181b/3f3f46?text=Featured+Anime";
  const title  = featured.name_en || featured.name;
  const slug   = featured.slug;
  const firstEpRow = featured.episodes?.[0];
  const firstEpNum = firstEpRow ? getEpisodeDisplayNumber(firstEpRow, 0) : null;
  const playHref = firstEpNum ? watchPageUrl(slug, firstEpNum) : `/anime/${slug}`;
  const detailsHref = `/anime/${slug}`;

  return (
    <section className="relative w-full h-[85vh] min-h-[640px] max-h-[880px] overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={bgImage}
          alt={title}
          className="w-full h-full object-cover object-center"
        />
        {/* Horizontal fade — text-side dark, image-side clear. Mirror in RTL. */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090b] via-[#09090b]/85 via-30% to-transparent rtl:bg-gradient-to-l" />
        {/* Subtle red neon wash on the text side — ties the hero to the brand. */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#880808]/35 via-transparent to-transparent rtl:bg-gradient-to-l" />
        {/* Bottom fade so the trending rail can sit cleanly on top of the hero. */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/40 to-transparent" />
        {/* Soft red glow blob anchored to the bottom-start corner. */}
        <div className="absolute -bottom-40 start-[-10%] w-[600px] h-[600px] rounded-full bg-[#880808]/25 blur-[120px] pointer-events-none" />
      </div>

      {/* Foreground content — pt offsets the fixed navbar (h-16/h-20),
          pb reserves space for the trending rail that overlaps the bottom
          (-mt-44 md:-mt-52). With justify-center the content lands exactly
          in the middle of the free space between them. */}
      <div className="container mx-auto px-4 md:px-8 relative z-10 h-full flex flex-col justify-center pt-16 md:pt-20 pb-44 md:pb-52">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="max-w-xl space-y-5 text-start"
        >
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-black text-white leading-[0.9] tracking-tight drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)]">
            {title}
          </h1>

          <div className="flex flex-wrap items-center gap-2">
            <AnimeRatingPill score={displayRating ?? null} pending={ratingPending} className="text-sm px-2.5 py-1" />
          </div>

          <p className="text-zinc-300 text-base md:text-lg leading-snug line-clamp-2 max-w-md">
            {featured.description?.trim() ||
              `شاهد أحدث الحلقات من «${title}» بجودة عالية وتجربة بث سلسة.`}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {/* Primary action — solid brand red. */}
            <Link
              href={playHref}
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-full font-bold text-sm hover:bg-primary-400 transition-all hover:scale-[1.03] shadow-[0_0_25px_rgba(136,8,8,0.45)]"
            >
              <Play className="w-4 h-4 fill-white" />
              ابدأ المشاهدة
            </Link>

            {/* Secondary action — outlined brand red, fills with subtle red glow on hover. */}
            <Link
              href={detailsHref}
              className="inline-flex items-center gap-2 px-6 py-3 bg-transparent border-2 border-primary text-primary rounded-full font-bold text-sm hover:bg-primary/10 hover:shadow-[0_0_25px_rgba(136,8,8,0.5)] transition-all hover:scale-[1.03]"
            >
              <Bookmark className="w-4 h-4" />
              التفاصيل
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
