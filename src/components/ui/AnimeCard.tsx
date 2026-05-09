"use client";

import { Link } from "@/i18n/routing";
import { motion } from "framer-motion";
import { Play } from "lucide-react";
import type { Anime } from "@/lib/api";

interface AnimeCardProps {
  // Accepts either a full Anime or a partial shape (Trending row passes an
  // enriched-but-not-full object). We only require slug + a name + an image.
  anime: Partial<Anime> & { slug: string };
  index?: number;
  featured?: boolean;
}

export default function AnimeCard({ anime, index = 0, featured = false }: AnimeCardProps) {
  const titleEn = anime.name_en || anime.name || "Unknown Anime";
  const titleAr = anime.name_ar || "";
  const thumbnail =
    anime.image ||
    anime.cover ||
    "https://placehold.co/400x600/18181b/3f3f46?text=No+Image";

  // Card always navigates to the details page. Selecting an episode happens there.
  const href = `/anime/${anime.slug}`;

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
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={thumbnail}
          alt={titleAr || titleEn}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          loading="lazy"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
          <div className="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
            <h3 className="text-white font-black text-sm md:text-base line-clamp-2 mb-1 tracking-tight uppercase">
              {titleEn}
            </h3>
            {titleAr && (
              <p className="text-zinc-400 font-medium text-[10px] md:text-xs line-clamp-1 mb-2" dir="rtl">
                {titleAr}
              </p>
            )}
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
          <div className="flex items-center justify-between">
            {anime.status && (
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-tighter">{anime.status}</p>
            )}
            {titleAr && (
              <p className="text-[10px] font-medium text-zinc-500 truncate max-w-[60%]" dir="rtl">
                {titleAr}
              </p>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
