"use client";

import { useState } from "react";
import { Search, Play, LayoutGrid } from "lucide-react";
import { Link } from "@/i18n/routing";
import type { Episode } from "@/lib/api";

interface EpisodesListProps {
  episodes: Episode[];
  animeSlug: string;
  animeCover?: string;
}

export default function EpisodesList({ episodes, animeSlug, animeCover }: EpisodesListProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredEpisodes = (episodes || []).filter((ep) => {
    const num   = String(ep.number || "");
    const title = (ep.title || "").toLowerCase();
    const q     = searchQuery.toLowerCase();
    return num.includes(searchQuery) || title.includes(q);
  });

  return (
    <section className="space-y-8" dir="rtl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <LayoutGrid className="w-5 h-5 text-primary" />
          </div>
          <h2 className="text-xl md:text-2xl font-black text-white tracking-tight">حلقات الأنمي</h2>
        </div>

        <div className="relative w-full md:w-80 group">
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-primary transition-colors" />
          <input
            type="text"
            placeholder="بحث عن رقم الحلقة..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-900/50 border border-white/5 rounded-xl py-3 pr-11 pl-4 text-sm text-white focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all placeholder:text-zinc-600"
          />
        </div>
      </div>

      {filteredEpisodes.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredEpisodes.map((ep, index) => {
            const epNumber  = ep.number || String(index + 1);
            const screenshot = ep.screenshot || animeCover || "https://placehold.co/1280x720/18181b/3f3f46?text=No+Thumbnail";
            const watchLink  = `/anime/${animeSlug}/watch/${epNumber}`;

            return (
              <Link
                key={ep.id || epNumber}
                href={watchLink}
                className="group relative flex flex-col bg-zinc-900/40 rounded-2xl overflow-hidden border border-white/5 hover:border-primary/30 transition-all duration-500 hover:-translate-y-1"
              >
                <div className="relative aspect-video overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={screenshot}
                    alt={ep.title || `الحلقة ${epNumber}`}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    loading="lazy"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />

                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-500 scale-75 group-hover:scale-100">
                    <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center shadow-[0_0_30px_rgba(136,8,8,0.6)]">
                      <Play className="w-5 h-5 text-white fill-white ml-1" />
                    </div>
                  </div>

                  <div className="absolute bottom-3 right-3 px-3 py-1 bg-black/80 backdrop-blur-md rounded-lg border border-white/10 text-white font-black text-sm z-10">
                    الحلقة {epNumber}
                  </div>
                </div>

                <div className="p-4">
                  <h3 className="text-zinc-300 font-bold text-sm line-clamp-1 group-hover:text-white transition-colors">
                    {ep.title || `الحلقة ${epNumber}`}
                  </h3>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="py-20 text-center bg-zinc-900/20 rounded-3xl border border-white/5 border-dashed">
          <p className="text-zinc-500 font-medium">
            {episodes.length === 0
              ? "لا توجد بيانات حلقات بعد. يرجى تشغيل scripts/fetch-full-catalog.mjs لتحميل الحلقات."
              : "لم يتم العثور على حلقات تطابق بحثك."}
          </p>
        </div>
      )}
    </section>
  );
}
