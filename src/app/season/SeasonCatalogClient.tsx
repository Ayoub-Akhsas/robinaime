"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import { cn } from "@/lib/utils";
import { PlayCircle, Search, Tv, ChevronLeft, ChevronRight } from "lucide-react";
import {
  collectSeasonGenres,
  sortSeasonByLatestCatalog,
  sortSeasonByPopularity,
  type AnimeSeasonListEntry,
} from "@/lib/seasonAnimeCatalog";
import { useJikanRatings } from "@/hooks/useJikanRatings";
import type { JikanRatingItem } from "@/lib/jikanRatingItem";
import AnimeRatingPill from "@/components/ui/AnimeRatingPill";

const ITEMS_PER_PAGE = 24;

const chipActive =
  "bg-primary text-white shadow-[0_0_15px_rgba(136,8,8,0.55)] scale-[1.02] z-10 ring-2 ring-primary/40";
const chipIdle =
  "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white border border-transparent";

type SortMode = "popular" | "latest";

interface SeasonCatalogClientProps {
  seasonAnimes: AnimeSeasonListEntry[];
  catalogYear: number;
}

export default function SeasonCatalogClient({ seasonAnimes, catalogYear }: SeasonCatalogClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>("popular");
  const [page, setPage] = useState(1);

  const genreOptions = useMemo(() => collectSeasonGenres(seasonAnimes), [seasonAnimes]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, selectedGenre, sortMode]);

  const sortedPool = useMemo(() => {
    const copy = [...seasonAnimes];
    copy.sort(sortMode === "popular" ? sortSeasonByPopularity : sortSeasonByLatestCatalog);
    return copy;
  }, [seasonAnimes, sortMode]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedPool.filter((row) => {
      if (selectedGenre != null) {
        const gs = row.genres ?? [];
        if (!gs.some((g) => String(g).trim() === selectedGenre)) return false;
      }
      if (!q) return true;
      const hay = `${row.name ?? ""} ${row.name_en ?? ""} ${row.name_ar ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [sortedPool, searchQuery, selectedGenre]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(
    () => filtered.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE),
    [filtered, safePage],
  );

  const jikanItems: JikanRatingItem[] = useMemo(
    () =>
      paginated.map((a) => ({
        slug: a.slug,
        mal_page: a.mal_page,
        name_en: a.name_en,
        name: a.name,
        name_ar: a.name_ar,
      })),
    [paginated],
  );

  const { getScore, isScorePending } = useJikanRatings(jikanItems, paginated.length > 0);

  const emptyAfterFilter = seasonAnimes.length > 0 && filtered.length === 0;
  const emptyCatalog = seasonAnimes.length === 0;

  return (
    <main className="min-h-screen pb-20 bg-[#09090b]">
      <Navbar />

      <div className="container mx-auto px-4 md:px-8 mt-28">
        <div className="flex flex-col gap-8">
          <div className="space-y-2 text-start">
            <h1 className="text-3xl md:text-4xl font-black text-white uppercase tracking-tighter">
              أنميات <span className="text-primary">الموسم</span>
            </h1>
            <p className="text-zinc-500 text-sm md:text-base" dir="rtl">
              اكتشف أحدث إصدارات الموسم الحالي
            </p>
            <p className="text-xs text-zinc-600" dir="rtl">
              يشمل عروض {catalogYear} والمسلسلات المستمرة
            </p>
          </div>

          <div className="space-y-4">
            <label className="sr-only" htmlFor="season-anime-search">
              بحث باسم الأنمي
            </label>
            <div className="relative group max-w-2xl">
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-primary transition-colors pointer-events-none" />
              <input
                id="season-anime-search"
                type="search"
                autoComplete="off"
                placeholder="ابحث بالاسم (عربي أو إنجليزي)…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={cn(
                  "w-full rounded-xl bg-zinc-900/50 border border-white/5 py-3.5 pr-12 pl-4 text-sm text-white font-medium",
                  "placeholder:text-zinc-600 tracking-tight",
                  "transition-all duration-300",
                  "hover:border-white/10 hover:bg-zinc-900/70",
                  "focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/25 focus:shadow-[0_0_24px_rgba(136,8,8,0.15)]",
                )}
              />
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-xs font-bold text-zinc-500 text-right" dir="rtl">
                الترتيب
              </p>
              <div className="flex flex-wrap gap-2 p-4 bg-zinc-900/50 rounded-2xl border border-white/5 backdrop-blur-sm">
                <button
                  type="button"
                  onClick={() => setSortMode("popular")}
                  className={cn(
                    "px-4 py-2.5 rounded-xl font-bold text-sm transition-all shrink-0",
                    sortMode === "popular" ? chipActive : chipIdle,
                  )}
                >
                  الأكثر مشاهدة
                </button>
                <button
                  type="button"
                  onClick={() => setSortMode("latest")}
                  className={cn(
                    "px-4 py-2.5 rounded-xl font-bold text-sm transition-all shrink-0",
                    sortMode === "latest" ? chipActive : chipIdle,
                  )}
                >
                  الأحدث في المكتبة
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-xs font-bold text-zinc-500 text-right" dir="rtl">
                التصنيف / النوع
              </p>
              <div className="flex flex-wrap gap-2 p-4 bg-zinc-900/50 rounded-2xl border border-white/5 backdrop-blur-sm">
                <button
                  type="button"
                  onClick={() => setSelectedGenre(null)}
                  className={cn(
                    "px-4 py-2.5 rounded-xl font-bold text-sm transition-all shrink-0",
                    selectedGenre === null ? chipActive : chipIdle,
                  )}
                >
                  الكل
                </button>
                {genreOptions.map((genre) => {
                  const isActive = selectedGenre === genre;
                  return (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => setSelectedGenre(isActive ? null : genre)}
                      className={cn(
                        "px-4 py-2.5 rounded-xl font-bold text-sm transition-all shrink-0 max-w-[14rem] truncate",
                        isActive ? chipActive : chipIdle,
                      )}
                      title={genre}
                    >
                      {genre}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {emptyCatalog || emptyAfterFilter ? (
            <div className="py-24 text-center">
              <PlayCircle className="w-16 h-16 text-zinc-800 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">لم يتم العثور على نتائج</h3>
              <p className="text-zinc-500" dir="rtl">
                {emptyCatalog
                  ? "لا توجد عروض موسمية مطابقة للمعايير الحالية في الكatalog."
                  : "جرّب تعديل البحث أو اختيار تصنيف آخر."}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-6">
                {paginated.map((anime) => {
                  const score = getScore(anime.slug);
                  const typeLabel = (anime.type || "TV").trim() || "TV";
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

                        <div className="absolute top-3 end-3 px-2 py-1 bg-primary/90 rounded-lg text-white text-[10px] font-black uppercase tracking-widest z-10 flex items-center gap-1">
                          <Tv className="w-3 h-3 shrink-0 opacity-95" aria-hidden />
                          {typeLabel}
                        </div>
                      </div>

                      <div className="p-4 space-y-2">
                        <h3 className="text-white font-bold text-sm leading-tight line-clamp-2 group-hover:text-primary transition-colors min-h-[2.5rem]">
                          {anime.name_en || anime.name}
                        </h3>
                        <p className="text-[11px] text-zinc-500 line-clamp-1" dir="rtl" title={(anime.genres ?? []).join("، ")}>
                          {(anime.genres ?? []).slice(0, 2).join(" · ") || "—"}
                        </p>
                        <div className="flex items-center justify-between pt-2 border-t border-white/5">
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
                          {anime.year ? (
                            <span className="text-[10px] font-bold text-zinc-500 tabular-nums">{anime.year}</span>
                          ) : null}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {totalPages > 1 ? (
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2" dir="ltr" aria-label="Pagination">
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
