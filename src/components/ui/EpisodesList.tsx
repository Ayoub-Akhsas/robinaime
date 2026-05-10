"use client";

import { useMemo, useState } from "react";
import { Search, LayoutGrid, Play } from "lucide-react";
import Link from "next/link";
import { getEpisodeDisplayNumber, watchPageUrl, type Episode } from "@/lib/api";
import { cn } from "@/lib/utils";

interface EpisodesListProps {
  episodes: Episode[];
  animeSlug: string;
  animeCover?: string;
}

function getScreenshot(ep: Episode, fallback?: string): string {
  const shot = (ep.screenshot || "").trim() || (ep.thumbnail || "").trim();
  if (shot) return shot;
  if (fallback?.trim()) return fallback;
  return "https://placehold.co/1280x720/18181b/3f3f46?text=No+Thumbnail";
}

export default function EpisodesList({ episodes, animeSlug, animeCover }: EpisodesListProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredEpisodes = useMemo(() => {
    const list = episodes || [];
    const q = searchQuery.toLowerCase().trim();
    if (!q) return list;
    return list.filter((ep) => {
      const idx = list.indexOf(ep);
      const num = getEpisodeDisplayNumber(ep, idx);
      const title = (ep.title || "").toLowerCase();
      return num.toLowerCase().includes(q) || title.includes(q);
    });
  }, [episodes, searchQuery]);

  return (
    <section className="space-y-8 font-cairo" dir="rtl">
      <div className="rounded-2xl border border-white/5 bg-[#111114]/40 p-6 md:p-8 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-8 pb-6 border-b border-white/5">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 shrink-0 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20 shadow-[0_0_20px_rgba(136,8,8,0.2)]">
              <LayoutGrid className="w-5 h-5 text-primary" />
            </div>
            <div className="space-y-1 text-right min-w-0">
              <h2 className="text-xl md:text-2xl font-black text-white tracking-tight">حلقات الأنمي</h2>
              <p className="text-xs md:text-sm text-zinc-500 font-medium">
                {episodes.length > 0
                  ? `${episodes.length} حلقة — اختر حلقة للمشاهدة`
                  : "لا توجد حلقات في الكتالوج الحالي"}
              </p>
            </div>
          </div>
        </div>

        {episodes.length > 0 && (
          <div className="mt-6">
            <label className="sr-only" htmlFor="episode-search">
              بحث عن حلقة
            </label>
            <div className="relative group max-w-2xl mr-auto ml-0">
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-primary transition-colors pointer-events-none" />
              <input
                id="episode-search"
                type="search"
                autoComplete="off"
                placeholder="ابحث برقم الحلقة أو عنوانها..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={cn(
                  "w-full rounded-xl bg-zinc-900/50 border border-white/5 py-3.5 pr-12 pl-4 text-sm text-white",
                  "placeholder:text-zinc-600 font-medium tracking-tight",
                  "transition-all duration-300",
                  "hover:border-white/10 hover:bg-zinc-900/70",
                  "focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/25 focus:shadow-[0_0_24px_rgba(136,8,8,0.15)]"
                )}
              />
            </div>
          </div>
        )}

        <div className="mt-8">
          {filteredEpisodes.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-5">
              {filteredEpisodes.map((ep, index) => {
                const idx = episodes.indexOf(ep);
                const stableIdx = idx >= 0 ? idx : index;
                const epNumber = getEpisodeDisplayNumber(ep, stableIdx);
                const screenshot = getScreenshot(ep, animeCover);
                const watchLink = watchPageUrl(animeSlug, epNumber);

                return (
                  <Link
                    key={ep.id || `${animeSlug}-ep-${epNumber}-${stableIdx}`}
                    href={watchLink}
                    className={cn(
                      "group relative block rounded-2xl overflow-hidden",
                      "bg-[#0a0a0d] border border-white/5",
                      "transition-all duration-300 ease-out",
                      "hover:scale-[1.035] hover:border-primary",
                      "hover:shadow-[0_0_28px_rgba(136,8,8,0.45),0_12px_40px_rgba(0,0,0,0.45)]",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090b]"
                    )}
                  >
                    <div className="relative aspect-video overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={screenshot}
                        alt={ep.title ? `${ep.title} — الحلقة ${epNumber}` : `الحلقة ${epNumber}`}
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                        loading="lazy"
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                      />

                      <div
                        className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black via-black/75 to-black/10 opacity-95 group-hover:opacity-100 transition-opacity duration-300"
                        aria-hidden
                      />

                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 scale-90 group-hover:scale-100">
                        <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center shadow-[0_0_28px_rgba(136,8,8,0.65)] border border-white/10">
                          <Play className="w-5 h-5 text-white fill-white translate-x-0.5" aria-hidden />
                        </div>
                      </div>

                      <div className="absolute inset-x-0 bottom-0 p-3 md:p-3.5 pt-10 bg-gradient-to-t from-black via-black/90 to-transparent">
                        <p className="text-white font-black text-sm md:text-base tracking-tight drop-shadow-md">
                          الحلقة {epNumber}
                        </p>
                        {ep.title?.trim() ? (
                          <p className="mt-0.5 text-[11px] md:text-xs text-zinc-400 font-bold line-clamp-2 leading-snug">
                            {ep.title}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="py-20 text-center rounded-2xl border border-dashed border-white/10 bg-zinc-900/20">
              <p className="text-zinc-500 font-medium text-sm md:text-base px-4">
                {episodes.length === 0
                  ? "لا توجد بيانات حلقات بعد. يرجى تشغيل scripts/fetch-full-catalog.mjs لتحميل الحلقات."
                  : "لم يتم العثور على حلقات تطابق بحثك."}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
