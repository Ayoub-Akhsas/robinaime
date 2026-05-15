"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Play } from "lucide-react";
import type { Anime } from "@/lib/api";
import AnimeRatingPill from "@/components/ui/AnimeRatingPill";

interface AnimeCardProps {
  anime: Partial<Anime> & { slug: string };
  index?: number;
  featured?: boolean;
  /** Merged Jikan + catalog score when parent batches ratings. */
  displayRating?: number | null;
  ratingPending?: boolean;
}

export default function AnimeCard({
  anime,
  index = 0,
  featured = false,
  displayRating,
  ratingPending,
}: AnimeCardProps) {
  const titleEn = anime.name_en || anime.name || "Unknown Anime";
  const thumbnail =
    anime.image ||
    anime.cover ||
    "https://placehold.co/400x600/18181b/3f3f46?text=No+Image";

  const href = `/anime/${anime.slug}`;
  const catalogR = typeof anime.rating === "number" && anime.rating > 0 ? anime.rating : null;
  const score = displayRating ?? catalogR;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      className="group relative"
    >
      <Link
        href={href}
        className="block relative w-full aspect-[2/3] rounded-2xl overflow-hidden bg-zinc-900 group border border-white/5 hover:border-primary/50 transition-all duration-500 shadow-2xl"
      >
        <div className="absolute top-3 end-3 z-20">
          <AnimeRatingPill score={score} pending={!!ratingPending && score == null} />
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={thumbnail}
          alt={titleEn}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          loading="lazy"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
          <div className="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
            <h3 className="text-white font-black text-sm md:text-base line-clamp-2 mb-1 tracking-tight uppercase">
              {titleEn}
            </h3>
            {anime.status && (
              <span className="inline-block px-2 py-0.5 bg-primary/20 text-primary text-[10px] uppercase font-black rounded tracking-widest">
                {anime.status}
              </span>
            )}
          </div>
        </div>

        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-white transform scale-75 group-hover:scale-100 transition-transform duration-300 shadow-[0_0_30px_rgba(136,8,8,0.7)]">
            <Play className="w-6 h-6 fill-white ml-1" />
          </div>
        </div>

        {featured && index < 10 && (
          <div
            className="absolute -top-2 -left-2 text-6xl md:text-8xl font-black text-transparent opacity-90 drop-shadow-xl z-10 select-none pointer-events-none"
            style={{ WebkitTextStroke: "2px rgba(255,255,255,0.8)" }}
          >
            {index + 1}
          </div>
        )}
      </Link>

      {!featured && (
        <div className="mt-3 space-y-1 px-1">
          <h3 className="text-sm font-black text-zinc-100 line-clamp-1 group-hover:text-primary transition-colors tracking-tight uppercase">
            {titleEn}
          </h3>
          {anime.status && (
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-tighter">{anime.status}</p>
          )}
        </div>
      )}
    </motion.div>
  );
}
