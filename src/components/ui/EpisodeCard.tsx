"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Play } from "lucide-react";
import { getEpisodeDisplayNumber, watchPageUrl, type Episode, type Anime } from "@/lib/api";
import AnimeRatingPill from "@/components/ui/AnimeRatingPill";

interface EpisodeCardProps {
  episode: Episode;
  anime: Pick<Anime, "slug" | "name" | "name_en" | "name_ar" | "image" | "mal_page">;
  index?: number;
  displayRating?: number | null;
  ratingPending?: boolean;
}

export default function EpisodeCard({
  episode,
  anime,
  index = 0,
  displayRating,
  ratingPending,
}: EpisodeCardProps) {
  const animeName = anime.name_en || anime.name || "";
  const epNumber = getEpisodeDisplayNumber(episode, index);
  const image     = episode.screenshot || anime.image || "https://placehold.co/400x600/18181b/3f3f46?text=No+Screenshot";
  const href = watchPageUrl(anime.slug, String(epNumber));
  const score = displayRating ?? null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index, 12) * 0.03 }}
      className="group relative font-cairo"
    >
      <Link
        href={href}
        className="block relative w-full aspect-[2/3] rounded-2xl overflow-hidden bg-zinc-900 border border-white/5 hover:border-primary/50 transition-all duration-500 shadow-2xl"
      >
        <div className="absolute top-3 end-3 z-20">
          <AnimeRatingPill score={score} pending={!!ratingPending && score == null} />
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt={episode.title || `${animeName} EP ${epNumber}`}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          loading="lazy"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
          <div className="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
            <h3 className="text-white font-black text-sm md:text-base line-clamp-2 mb-1 tracking-tight uppercase">
              {animeName}
            </h3>
            <span className="inline-block px-2 py-0.5 bg-primary/20 text-primary text-[10px] uppercase font-black rounded tracking-widest">
              EP {epNumber}
            </span>
          </div>
        </div>

        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-white transform scale-75 group-hover:scale-100 transition-transform duration-300 shadow-[0_0_30px_rgba(136,8,8,0.7)]">
            <Play className="w-6 h-6 fill-white ml-1" />
          </div>
        </div>

        <div className="absolute top-3 start-3 px-2.5 py-1 bg-primary text-white text-[10px] font-black rounded-lg shadow-[0_0_15px_rgba(136,8,8,0.6)] z-10 pointer-events-none">
          EP {epNumber}
        </div>
      </Link>

      <div className="mt-3 space-y-1 px-1">
        <h3 className="text-sm font-black text-zinc-100 line-clamp-1 group-hover:text-primary transition-colors tracking-tight uppercase">
          {animeName}
        </h3>
        <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-tighter">
          الحلقة {epNumber}
        </p>
      </div>
    </motion.div>
  );
}
