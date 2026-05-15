"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import { cn } from "@/lib/utils";
import { PlayCircle, Tag, ChevronLeft, ChevronRight } from "lucide-react";
import {
  DIRECTORY_NAVIGATION_LETTERS,
  animeMatchesDirectoryLetter,
  type AnimeDirectoryEntry,
} from "@/lib/animeDirectoryFilter";
import { useJikanRatings } from "@/hooks/useJikanRatings";
import type { JikanRatingItem } from "@/lib/jikanRatingItem";
import AnimeRatingPill from "@/components/ui/AnimeRatingPill";

const ITEMS_PER_PAGE = 24;

export default function AnimeListClient({ catalog }: { catalog: AnimeDirectoryEntry[] }) {
  const [selectedLetter, setSelectedLetter] = useState<string | null>("A");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [selectedLetter]);

  const filteredAnimes = useMemo(() => {
    if (selectedLetter == null || selectedLetter === "") return catalog;
    return catalog.filter((a) => animeMatchesDirectoryLetter(a, selectedLetter));
  }, [catalog, selectedLetter]);

  const totalPages = Math.max(1, Math.ceil(filteredAnimes.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedAnimes = useMemo(
    () => filteredAnimes.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE),
    [filteredAnimes, safePage],
  );

  const jikanItems: JikanRatingItem[] = useMemo(
    () =>
      paginatedAnimes.map((a) => ({
        slug: a.slug,
        mal_page: a.mal_page,
        name_en: a.name_en,
        name: a.name,
        name_ar: a.name_ar,
      })),
    [paginatedAnimes],
  );

  const { getScore, isScorePending } = useJikanRatings(jikanItems, paginatedAnimes.length > 0);

  return (
    <main className="min-h-screen pb-20 bg-[#09090b]">
      <Navbar />

      <div className="container mx-auto px-4 md:px-8 mt-28">
        <div className="flex flex-col gap-8">
          <div className="space-y-2 text-start">
            <h1 className="text-3xl md:text-4xl font-black text-white uppercase tracking-tighter">
              دليل <span className="text-primary">الأنمي</span>
            </h1>
            <p className="text-zinc-500 text-sm md:text-base">تصفح مكتبتنا الكاملة محلياً بسرعة فائقة</p>
          </div>

          <div className="flex flex-wrap gap-2 p-4 bg-zinc-900/50 rounded-2xl border border-white/5 backdrop-blur-sm">
            {DIRECTORY_NAVIGATION_LETTERS.map((letter) => {
              const isActive = selectedLetter === letter;
              return (
                <button
                  key={letter}
                  type="button"
                  onClick={() => setSelectedLetter(letter)}
                  className={cn(
                    "w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-xl font-bold transition-all shrink-0",
                    isActive
                      ? "bg-primary text-white shadow-[0_0_15px_rgba(136,8,8,0.55)] scale-110 z-10 ring-2 ring-primary/40"
                      : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white",
                  )}
                >
                  {letter}
                </button>
              );
            })}
          </div>

          {filteredAnimes.length === 0 ? (
            <div className="py-24 text-center">
              <PlayCircle className="w-16 h-16 text-zinc-800 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">لم يتم العثور على نتائج</h3>
              <p className="text-zinc-500">جرب اختيار حرف آخر من القائمة أعلاه.</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-6">
                {paginatedAnimes.map((anime) => {
                  const score = getScore(anime.slug);
                  return (
                  <Link
                    key={anime.id}
                    href={`/anime/${anime.slug}`}
                    className="group relative flex flex-col bg-zinc-900 rounded-2xl overflow-hidden border border-white/5 hover:border-primary/50 transition-all duration-500 hover:-translate-y-2 shadow-xl"
                  >
                    <div className="relative aspect-[3/4.5] overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={anime.image || "https://placehold.co/400x600/18181b/3f3f46?text=No+Image"}
                        alt={anime.name_en || anime.name}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent opacity-60" />

                      <div className="absolute top-3 start-3 z-10">
                        <AnimeRatingPill score={score} pending={isScorePending(anime.slug)} />
                      </div>

                      <div className="absolute top-3 end-3 px-2 py-1 bg-primary/90 rounded-lg text-white text-[10px] font-black uppercase tracking-widest z-10">
                        {anime.type || "TV"}
                      </div>
                    </div>

                    <div className="p-4 space-y-2">
                      <h3 className="text-white font-bold text-sm leading-tight line-clamp-2 group-hover:text-primary transition-colors min-h-[2.5rem]">
                        {anime.name_en || anime.name}
                      </h3>
                      <div className="flex items-center justify-between pt-2 border-t border-white/5">
                        <div className="flex items-center gap-1.5 text-zinc-500">
                          <Tag className="w-3 h-3" />
                          <span className="text-[11px] font-medium">{anime.episode_count} حلقات</span>
                        </div>
                        <span
                          className={cn(
                            "text-[10px] font-bold px-2 py-0.5 rounded",
                            anime.status === "Completed"
                              ? "bg-green-500/10 text-green-500"
                              : "bg-blue-500/10 text-blue-500",
                          )}
                        >
                          {anime.status === "Completed" ? "مكتمل" : "مستمر"}
                        </span>
                      </div>
                    </div>
                  </Link>
                  );
                })}
              </div>

              {totalPages > 1 ? (
                <div
                  className="flex flex-wrap items-center justify-center gap-3 pt-2"
                  dir="ltr"
                  aria-label="Pagination"
                >
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold border transition-colors",
                      safePage <= 1
                        ? "border-white/5 text-zinc-600 cursor-not-allowed"
                        : "border-white/10 text-zinc-200 hover:border-primary/40 hover:text-white",
                    )}
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden />
                    السابق
                  </button>
                  <span className="text-sm font-bold text-zinc-400 tabular-nums">
                    {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold border transition-colors",
                      safePage >= totalPages
                        ? "border-white/5 text-zinc-600 cursor-not-allowed"
                        : "border-white/10 text-zinc-200 hover:border-primary/40 hover:text-white",
                    )}
                  >
                    التالي
                    <ChevronRight className="w-4 h-4" aria-hidden />
                  </button>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
