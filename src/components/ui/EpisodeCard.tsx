"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Play } from "lucide-react";
import { getEpisodeDisplayNumber, watchPageUrl, type Episode, type Anime } from "@/lib/api";

interface EpisodeCardProps {
  episode: Episode;
  anime: Pick<Anime, "slug" | "name" | "name_en" | "name_ar" | "image">;
  index?: number;
}

export default function EpisodeCard({ episode, anime, index = 0 }: EpisodeCardProps) {
  const animeName = anime.name_en || anime.name || "";
  const epNumber = getEpisodeDisplayNumber(episode, index);
  const image     = episode.screenshot || anime.image || "https://placehold.co/400x225/18181b/3f3f46?text=No+Screenshot";
  const href = watchPageUrl(anime.slug, String(epNumber));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.03 }}
      className="group font-cairo"
    >
      <Link
        href={href}
        className="block relative w-full aspect-video rounded-2xl overflow-hidden bg-zinc-900 border border-white/5 hover:border-primary/50 transition-all duration-500 shadow-xl group"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt={episode.title || `${animeName} EP ${epNumber}`}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          loading="lazy"
        />

        <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors duration-300" />

        <div className="absolute top-3 left-3 px-2.5 py-1 bg-primary text-white text-[10px] font-black rounded-lg shadow-[0_0_15px_rgba(136,8,8,0.6)] z-10">
          EP {epNumber}
        </div>

        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white transform scale-75 group-hover:scale-100 transition-transform duration-300 border border-white/30 shadow-[0_0_20px_rgba(255,255,255,0.2)]">
            <Play className="w-5 h-5 fill-white ml-1" />
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/95 via-black/50 to-transparent">
          <h4 className="text-white font-bold text-sm line-clamp-1 group-hover:text-primary transition-colors">
            {animeName}
          </h4>
        </div>
      </Link>
    </motion.div>
  );
}
