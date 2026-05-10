"use client";

import { useMemo, useState } from "react";
import VideoPlayer from "@/components/ui/VideoPlayer";
import {
  Search,
  ChevronRight,
  ChevronLeft,
  LayoutGrid,
  Calendar,
  AlertTriangle,
  FileText,
} from "lucide-react";
import type { Episode } from "@/lib/api";
import { getEpisodeDisplayNumber, watchPageUrl } from "@/lib/api";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface WatchClientProps {
  /** Raw `[episodeNumber]` route param (may be encoded). */
  watchEpisodeParam: string;
  episode: Episode;
  allEpisodes: Episode[];
  animeSlug: string;
  /** Shown in header + center pill (e.g. English title). */
  animeTitleLine: string;
  /** Optional Arabic title for secondary line / a11y. */
  animeTitleAr?: string;
  /** Preformatted Arabic date label, or null to hide. */
  episodeAddedLabel?: string | null;
}

export default function WatchClient({
  watchEpisodeParam,
  episode,
  allEpisodes,
  animeSlug,
  animeTitleLine,
  animeTitleAr,
  episodeAddedLabel,
}: WatchClientProps) {
  const [activeUrl, setActiveUrl] = useState(() => episode.servers?.[0]?.url ?? "");
  const [searchTerm, setSearchTerm] = useState("");
  const [descOpen, setDescOpen] = useState(false);

  const displayEp = useMemo(
    () => decodeURIComponent(watchEpisodeParam).trim(),
    [watchEpisodeParam]
  );

  const currentIndex = useMemo(() => {
    let i = allEpisodes.findIndex((e, idx) => getEpisodeDisplayNumber(e, idx) === displayEp);
    if (i >= 0) return i;
    i = allEpisodes.findIndex((e) => e.id === episode.id);
    return i;
  }, [allEpisodes, displayEp, episode.id]);

  const prevEp = currentIndex > 0 ? allEpisodes[currentIndex - 1]! : null;
  const nextEp =
    currentIndex >= 0 && currentIndex < allEpisodes.length - 1
      ? allEpisodes[currentIndex + 1]!
      : null;

  const prevHref = prevEp
    ? watchPageUrl(animeSlug, getEpisodeDisplayNumber(prevEp, currentIndex - 1))
    : null;
  const nextHref = nextEp
    ? watchPageUrl(animeSlug, getEpisodeDisplayNumber(nextEp, currentIndex + 1))
    : null;

  const filteredEpisodes = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return allEpisodes;
    return allEpisodes.filter((ep, idx) => {
      const num = getEpisodeDisplayNumber(ep, idx);
      const title = (ep.title || "").toLowerCase();
      return num.toLowerCase().includes(q) || title.includes(q);
    });
  }, [allEpisodes, searchTerm]);

  const servers = episode.servers ?? [];
  const hasStream = Boolean(activeUrl);

  return (
    <div className={cn("watch-luxury-bg rounded-3xl border border-white/5 overflow-hidden")}>
      <header className="w-full bg-white text-zinc-950 py-3.5 px-4 md:px-8 shadow-[0_1px_0_rgba(0,0,0,0.06)] border-b border-zinc-200/90">
        <h1 className="text-center text-base md:text-lg font-black tracking-tight leading-snug">
          <span className="font-black">{animeTitleLine}</span>
          <span className="mx-2 font-normal text-zinc-400">—</span>
          <span className="tabular-nums text-zinc-900">الحلقة {displayEp}</span>
        </h1>
        {animeTitleAr && animeTitleAr !== animeTitleLine ? (
          <p className="text-center text-xs text-zinc-500 mt-1 font-bold" dir="rtl">
            {animeTitleAr}
          </p>
        ) : null}
      </header>

      <div className="p-4 md:p-8 lg:p-10" dir="rtl">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-10">
          {/* Sidebar first in DOM → appears on the right under RTL row */}
          <aside className="w-full lg:w-[min(100%,20rem)] shrink-0 flex flex-col rounded-2xl border border-white/5 bg-[#111114]/70 backdrop-blur-md shadow-xl overflow-hidden transition-shadow duration-300 hover:shadow-[0_0_40px_rgba(0,0,0,0.35)]">
            <div className="p-5 border-b border-white/5 bg-[#111114]/90">
              <h2 className="text-base font-black text-white text-right tracking-tight">جميع حلقات الأنمي</h2>
            </div>

            <div className="flex-1 p-2 overflow-y-auto max-h-[min(70vh,640px)] custom-scrollbar space-y-1">
              {filteredEpisodes.length > 0 ? (
                filteredEpisodes.map((ep, idx) => {
                  let stable = allEpisodes.indexOf(ep);
                  if (stable < 0) stable = allEpisodes.findIndex((e) => e.id === ep.id);
                  if (stable < 0) stable = idx;
                  const num = getEpisodeDisplayNumber(ep, stable);
                  const active = ep.id === episode.id || num === displayEp;
                  return (
                    <Link
                      key={ep.id ?? `${animeSlug}-${num}`}
                      href={watchPageUrl(animeSlug, num)}
                      className={cn(
                        "w-full block text-right px-5 py-3.5 rounded-xl text-sm font-bold transition-all duration-200 border",
                        active
                          ? "text-white bg-primary border-primary shadow-[0_0_22px_rgba(136,8,8,0.45)]"
                          : "text-zinc-500 border-transparent hover:text-zinc-100 hover:bg-white/5"
                      )}
                    >
                      الحلقة {num}
                    </Link>
                  );
                })
              ) : (
                <div className="py-16 text-center text-zinc-600 text-xs font-bold">لا توجد حلقات مطابقة</div>
              )}
            </div>

            <div className="p-4 bg-[#111114]/90 border-t border-white/5">
              <label className="sr-only" htmlFor="watch-ep-search">
                البحث عن حلقة
              </label>
              <div className="relative group">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-primary transition-colors pointer-events-none" />
                <input
                  id="watch-ep-search"
                  type="search"
                  autoComplete="off"
                  placeholder="البحث عن حلقة"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={cn(
                    "w-full rounded-xl bg-zinc-900/50 border border-white/5 py-3 pr-11 pl-3 text-xs text-white font-medium",
                    "placeholder:text-zinc-600 transition-all duration-200",
                    "hover:border-white/10 focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/25"
                  )}
                />
              </div>
            </div>
          </aside>

          <div className="flex-1 min-w-0 space-y-5">
            <div
              className={cn(
                "flex flex-wrap items-center gap-4 text-sm",
                episodeAddedLabel ? "justify-between" : ""
              )}
            >
              <button
                type="button"
                className="inline-flex items-center gap-2 text-zinc-400 hover:text-primary font-bold transition-colors duration-200"
                onClick={() => {
                  const subject = encodeURIComponent(`إبلاغ — ${animeTitleLine} — الحلقة ${displayEp}`);
                  window.location.href = `mailto:?subject=${subject}`;
                }}
              >
                <AlertTriangle className="w-4 h-4 shrink-0 text-primary/90" aria-hidden />
                الإبلاغ عن مشكلة
              </button>
              {episodeAddedLabel ? (
                <span className="inline-flex items-center gap-2 text-zinc-500 font-bold">
                  <Calendar className="w-4 h-4 text-primary shrink-0" aria-hidden />
                  <span>أضيفت في {episodeAddedLabel}</span>
                </span>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-white/5 pb-4">
              {servers.length > 0 ? (
                servers.map((server, idx) => {
                  const isActive = activeUrl === server.url;
                  return (
                    <button
                      key={`${server.name}-${idx}-${server.url}`}
                      type="button"
                      onClick={() => setActiveUrl(server.url)}
                      className={cn(
                        "text-sm font-black tracking-tight transition-all duration-200 px-1 py-0.5 rounded-md border-b-2 -mb-[2px]",
                        isActive
                          ? "text-primary border-primary drop-shadow-[0_0_12px_rgba(136,8,8,0.35)]"
                          : "text-zinc-500 border-transparent hover:text-zinc-200 hover:border-white/20"
                      )}
                    >
                      {server.name?.trim() || `سيرفر ${idx + 1}`}
                    </button>
                  );
                })
              ) : (
                <span className="text-xs text-zinc-500 font-medium">
                  لا توجد سيرفرات — شغّل scripts/fetch-full-catalog.mjs لتحميل روابط المشاهدة.
                </span>
              )}
            </div>

            <div
              className={cn(
                "rounded-2xl overflow-hidden bg-black aspect-video border shadow-2xl transition-[box-shadow,border-color] duration-300",
                hasStream ? "border-primary/25 shadow-[0_0_36px_rgba(136,8,8,0.18)]" : "border-white/10"
              )}
            >
              {hasStream ? (
                <VideoPlayer key={activeUrl} url={activeUrl} />
              ) : (
                <div className="w-full h-full min-h-[220px] flex flex-col items-center justify-center gap-3 px-6 text-center bg-[#0a0a0d]">
                  <p className="text-zinc-400 text-sm md:text-base font-bold leading-relaxed max-w-md">
                    {servers.length === 0
                      ? "لا توجد سيرفرات لهذه الحلقة حالياً."
                      : "يرجى اختيار سيرفر المشاهدة من السيرفرات بالأعلى"}
                  </p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="order-2 sm:order-1">
                {prevHref ? (
                  <Link
                    href={prevHref}
                    className="flex w-full items-center justify-center gap-2 py-3.5 px-3 rounded-xl font-bold text-sm text-zinc-200 bg-[#111114] border border-white/5 hover:border-primary/40 hover:text-white hover:shadow-[0_0_20px_rgba(136,8,8,0.2)] transition-all duration-200"
                  >
                    <ChevronRight className="w-5 h-5 shrink-0 text-primary" />
                    الحلقة السابقة
                  </Link>
                ) : (
                  <div className="h-full min-h-[3rem]" aria-hidden />
                )}
              </div>

              <div className="order-1 sm:order-2">
                <Link
                  href={`/anime/${animeSlug}`}
                  className="flex w-full items-center justify-center gap-2 py-3.5 px-4 rounded-full font-black text-sm text-white bg-primary border border-primary/80 shadow-[0_0_24px_rgba(136,8,8,0.45)] hover:bg-primary-400 hover:shadow-[0_0_32px_rgba(136,8,8,0.55)] transition-all duration-200"
                >
                  <LayoutGrid className="w-4 h-4 shrink-0" />
                  <span className="truncate">{animeTitleLine}</span>
                </Link>
              </div>

              <div className="order-3">
                {nextHref ? (
                  <Link
                    href={nextHref}
                    className="flex w-full items-center justify-center gap-2 py-3.5 px-3 rounded-xl font-bold text-sm text-zinc-200 bg-[#111114] border border-white/5 hover:border-primary/40 hover:text-white hover:shadow-[0_0_20px_rgba(136,8,8,0.2)] transition-all duration-200"
                  >
                    الحلقة التالية
                    <ChevronLeft className="w-5 h-5 shrink-0 text-primary" />
                  </Link>
                ) : (
                  <div className="h-full min-h-[3rem]" aria-hidden />
                )}
              </div>
            </div>

            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setDescOpen((o) => !o)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-black border transition-all duration-200",
                  descOpen
                    ? "bg-primary text-white border-primary shadow-[0_0_24px_rgba(136,8,8,0.4)]"
                    : "bg-primary/10 text-primary border-primary/35 hover:bg-primary/20 hover:shadow-[0_0_20px_rgba(136,8,8,0.3)]"
                )}
              >
                <FileText className="w-4 h-4 shrink-0" />
                وصف الحلقة
              </button>
            </div>

            {descOpen ? (
              <div
                className="rounded-2xl border border-white/5 bg-[#111114]/80 p-5 text-sm text-zinc-300 leading-relaxed text-right transition-opacity duration-200"
                dir="rtl"
              >
                <p className="font-bold text-white mb-2">الحلقة {displayEp}</p>
                <p>{episode.title?.trim() || "لا يوجد وصف نصي لهذه الحلقة في الكتالوج."}</p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
