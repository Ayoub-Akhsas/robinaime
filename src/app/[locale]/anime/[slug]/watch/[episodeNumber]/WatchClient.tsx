"use client";

import { useState, useEffect, useMemo } from "react";
import VideoPlayer from "@/components/ui/VideoPlayer";
import { Search, ChevronRight, ChevronLeft, LayoutGrid, MonitorPlay } from "lucide-react";
import type { Episode } from "@/lib/api";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";

interface WatchClientProps {
  initialEpisode: Episode;
  allEpisodes: Episode[];
  animeSlug: string;
  animeTitle: string;
}

export default function WatchClient({ initialEpisode, allEpisodes, animeSlug, animeTitle }: WatchClientProps) {
  const [currentEpisode, setCurrentEpisode] = useState<Episode>(initialEpisode);
  const [activeUrl, setActiveUrl] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    const servers = currentEpisode?.servers || [];
    setActiveUrl(servers[0]?.url || "");
  }, [currentEpisode]);

  const epNumber = currentEpisode?.number || "1";

  const filteredEpisodes = useMemo(() => {
    const q = (searchTerm || "").toLowerCase().trim();
    return (allEpisodes || []).filter(ep => {
      if (!ep) return false;
      const title = (ep.title || "").toLowerCase();
      const num   = String(ep.number || "").toLowerCase();
      return title.includes(q) || num.includes(q);
    });
  }, [allEpisodes, searchTerm]);

  const currentIndex = allEpisodes.findIndex(e => e.id === currentEpisode?.id || String(e.number) === String(epNumber));
  const prevEpisode  = currentIndex > 0 ? allEpisodes[currentIndex - 1] : null;
  const nextEpisode  = currentIndex !== -1 && currentIndex < allEpisodes.length - 1 ? allEpisodes[currentIndex + 1] : null;

  const handleEpisodeChange = (episode: Episode) => {
    setCurrentEpisode(episode);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="flex flex-col gap-8" dir="rtl">
      <div className="text-center bg-[#111114]/60 py-6 rounded-2xl border border-white/5">
        <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
          {animeTitle} - <span className="text-primary drop-shadow-[0_0_12px_rgba(136,8,8,0.5)]">الحلقة {epNumber}</span>
        </h1>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="flex-1 space-y-6">
          <div className="flex items-center gap-4 bg-[#111114]/80 p-3 rounded-xl border border-white/5 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-2 shrink-0 px-2 border-l border-white/10 ml-2">
              <MonitorPlay className="w-4 h-4 text-primary" />
              <span className="text-[10px] font-black uppercase text-zinc-400 tracking-widest">السيرفرات:</span>
            </div>
            <div className="flex items-center gap-3">
              {(currentEpisode?.servers || []).map((server, idx) => {
                const isActive = activeUrl === server.url;
                return (
                  <button
                    key={server.name + idx}
                    onClick={() => setActiveUrl(server.url)}
                    className={cn(
                      "px-4 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap border",
                      isActive
                        ? "bg-primary/15 text-primary border-primary/50 shadow-[0_0_15px_rgba(136,8,8,0.35)]"
                        : "text-zinc-500 hover:text-zinc-300 bg-transparent border-transparent"
                    )}
                  >
                    {server.name || `Server ${idx + 1}`}
                  </button>
                );
              })}
              {(!currentEpisode?.servers || currentEpisode.servers.length === 0) && (
                <span className="text-xs text-zinc-600 italic">لا توجد سيرفرات لهذه الحلقة. شغّل scripts/fetch-full-catalog.mjs لتحميل البيانات.</span>
              )}
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden bg-black aspect-video border border-white/10 shadow-2xl">
            {activeUrl ? (
              <VideoPlayer url={activeUrl} />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center space-y-4 bg-[#0a0a0d]">
                <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin shadow-[0_0_20px_rgba(136,8,8,0.5)]" />
                <p className="text-zinc-500 text-sm font-bold">جاري تحميل المشغل...</p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-4 pt-2">
            <div className="flex-1">
              {prevEpisode && (
                <button
                  onClick={() => handleEpisodeChange(prevEpisode)}
                  className="w-full flex items-center justify-center gap-2 py-4 bg-[#111114] hover:bg-[#1a1a1e] text-zinc-300 rounded-xl font-bold text-sm transition-all border border-white/5"
                >
                  <ChevronRight className="w-5 h-5" />
                  الحلقة السابقة
                </button>
              )}
            </div>

            <Link
              href={`/anime/${animeSlug}`}
              className="flex-1 flex items-center justify-center gap-2 py-4 bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20 hover:shadow-[0_0_20px_rgba(136,8,8,0.4)] rounded-xl font-black text-sm transition-all"
            >
              <LayoutGrid className="w-4 h-4" />
              {animeTitle}
            </Link>

            <div className="flex-1">
              {nextEpisode && (
                <button
                  onClick={() => handleEpisodeChange(nextEpisode)}
                  className="w-full flex items-center justify-center gap-2 py-4 bg-[#111114] hover:bg-[#1a1a1e] text-zinc-300 rounded-xl font-bold text-sm transition-all border border-white/5"
                >
                  الحلقة التالية
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="w-full lg:w-80 shrink-0 flex flex-col bg-[#111114]/60 border border-white/5 rounded-3xl overflow-hidden shadow-xl">
          <div className="p-6 border-b border-white/5 bg-[#111114]/80">
            <h3 className="text-lg font-black text-white text-right">جميع حلقات الأنمي</h3>
          </div>

          <div className="flex-1 p-2 overflow-y-auto max-h-[600px] custom-scrollbar space-y-1">
            {filteredEpisodes.length > 0 ? (
              filteredEpisodes.map((ep) => {
                const isActive = currentEpisode?.id === ep.id || String(currentEpisode?.number) === String(ep.number);
                return (
                  <button
                    key={ep.id ?? ep.number}
                    onClick={() => handleEpisodeChange(ep)}
                    className={cn(
                      "w-full text-right px-6 py-4 rounded-xl text-sm font-bold transition-all border border-transparent",
                      isActive
                        ? "text-primary bg-primary/10 font-black border-primary/30 shadow-[inset_0_0_15px_rgba(136,8,8,0.15)]"
                        : "text-zinc-500 hover:text-zinc-200 hover:bg-white/5"
                    )}
                  >
                    الحلقة {ep.number || "?"}
                  </button>
                );
              })
            ) : (
              <div className="py-20 text-center text-zinc-600 text-xs font-bold">لا توجد حلقات مطابقة</div>
            )}
          </div>

          <div className="p-4 bg-[#111114]/80 border-t border-white/5">
            <div className="relative group">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-primary transition-colors" />
              <input
                type="text"
                placeholder="ابحث عن حلقة..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[#0a0a0d] border border-white/5 rounded-xl py-3 pr-11 pl-4 text-xs text-white focus:outline-none focus:border-primary/50 transition-all placeholder:text-zinc-700"
              />
            </div>
          </div>
        </div>
      </div>

      <style jsx global>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 20px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(136,8,8,0.4); }
      `}</style>
    </div>
  );
}
