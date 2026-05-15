"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import VideoPlayer from "@/components/ui/VideoPlayer";
import {
  Search,
  ChevronRight,
  ChevronLeft,
  LayoutGrid,
  Calendar,
  AlertTriangle,
  FileText,
  Play,
  Download,
  Loader2,
} from "lucide-react";
import type { Episode, Server } from "@/lib/api";
import { getEpisodeDisplayNumber, watchPageUrl } from "@/lib/api";
import { categorizeWatchServers } from "@/lib/watchServers";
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
  const [searchTerm, setSearchTerm] = useState("");
  const [descOpen, setDescOpen] = useState(false);
  const [liveServers, setLiveServers] = useState<Server[] | null>(null);
  const [serversLoading, setServersLoading] = useState(true);
  const [serversError, setServersError] = useState(false);
  const [streamSwitchBusy, setStreamSwitchBusy] = useState(false);

  const loadEpisodeServers = useCallback(async (): Promise<Server[]> => {
    const id = episode.id;
    if (id == null || Number.isNaN(Number(id))) {
      throw new Error("invalid_episode");
    }
    const r = await fetch(`/api/episode/${id}`, { cache: "no-store" });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const data = (await r.json()) as { servers?: Server[] };
    return Array.isArray(data.servers) ? data.servers : [];
  }, [episode.id]);

  const handleStreamSelect = useCallback(
    async (server: Server, idx: number) => {
      setStreamSwitchBusy(true);
      try {
        const list = await loadEpisodeServers();
        setLiveServers(list);
        const { streaming: st } = categorizeWatchServers(list);
        const name = (server.name || "").trim();
        const fresh =
          st.find((s) => (s.name || "").trim() === name) ||
          st.find((s) => s.url === server.url) ||
          st[idx] ||
          st[0];
        setActiveUrl(fresh?.url ?? server.url);
      } catch {
        setActiveUrl(server.url);
      } finally {
        setStreamSwitchBusy(false);
      }
    },
    [loadEpisodeServers],
  );

  useEffect(() => {
    let cancelled = false;
    const id = episode.id;
    if (id == null || Number.isNaN(Number(id))) {
      setLiveServers(null);
      setServersError(true);
      setServersLoading(false);
      return () => {
        cancelled = true;
      };
    }

    setServersLoading(true);
    setServersError(false);
    setLiveServers(null);

    loadEpisodeServers()
      .then((list) => {
        if (!cancelled) {
          setLiveServers(list);
          setServersError(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLiveServers(null);
          setServersError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setServersLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [episode.id, loadEpisodeServers]);

  const effectiveServers = useMemo((): Server[] => {
    if (liveServers !== null) return liveServers;
    if (serversLoading) return [];
    if (serversError) return episode.servers ?? [];
    return episode.servers ?? [];
  }, [liveServers, serversLoading, serversError, episode.servers]);

  const { streaming, downloads } = useMemo(
    () => categorizeWatchServers(effectiveServers),
    [effectiveServers]
  );

  const [activeUrl, setActiveUrl] = useState("");

  useEffect(() => {
    const first = streaming[0]?.url ?? "";
    if (!first) {
      setActiveUrl("");
      return;
    }
    setActiveUrl((prev) => (streaming.some((s) => s.url === prev) ? prev : first));
  }, [streaming]);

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

  const hasStream = Boolean(activeUrl);

  return (
    <div className={cn("watch-luxury-bg rounded-3xl border border-white/5 overflow-visible")}>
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
            <div className="p-5 border-b border-primary/20 bg-gradient-to-l from-[#111114] to-[#15151a]">
              <h2 className="text-base font-black text-white text-right tracking-tight">جميع حلقات الأنمي</h2>
              <p className="text-[11px] text-zinc-500 font-medium text-right mt-1">اختر حلقة للمشاهدة</p>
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
                        "w-full block text-right px-5 py-3.5 rounded-full text-sm font-bold transition-all duration-200 border",
                        active
                          ? "text-white bg-[#880808] border-[#660606] shadow-[0_0_22px_rgba(136,8,8,0.45)] ring-1 ring-primary/30"
                          : "text-zinc-500 border-transparent hover:text-zinc-100 hover:bg-white/5 hover:border-primary/20"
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

          <div className="flex-1 min-w-0 space-y-6">
            {/* Servers + downloads: vertical stack (watching → downloads), then player — dark luxury + #880808 */}
            <section
              className={cn(
                "rounded-2xl border border-white/5 bg-[#111114]/55 backdrop-blur-md shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]",
                "p-4 md:p-6 space-y-5"
              )}
              aria-label="السيرفرات والتحميل"
            >
              {/* Physical LTR so report = screen-left, date = screen-right regardless of page RTL */}
              <div
                className="flex flex-wrap items-center justify-between gap-3 gap-y-2 border-b border-white/5 pb-4 text-sm"
                dir="ltr"
              >
                <button
                  type="button"
                  className="inline-flex items-center gap-2 text-zinc-400 hover:text-primary font-bold transition-colors duration-200 order-1"
                  onClick={() => {
                    const subject = encodeURIComponent(`إبلاغ — ${animeTitleLine} — الحلقة ${displayEp}`);
                    window.location.href = `mailto:?subject=${subject}`;
                  }}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 text-primary" aria-hidden />
                  الإبلاغ عن مشكلة
                </button>
                {episodeAddedLabel ? (
                  <span className="inline-flex items-center gap-2 text-zinc-500 font-bold order-2 ms-auto" dir="rtl">
                    <Calendar className="w-4 h-4 text-primary shrink-0" aria-hidden />
                    <span>أضيفت في {episodeAddedLabel}</span>
                  </span>
                ) : (
                  <span className="order-2 ms-auto" aria-hidden />
                )}
              </div>

              {/* Watching servers — heading RTL right */}
              <div className="space-y-3" dir="rtl">
                <div className="flex items-center justify-end gap-2">
                  <h3 className="text-right text-base md:text-lg font-black text-white tracking-tight">
                    سيرفرات المشاهدة
                  </h3>
                  {serversLoading || streamSwitchBusy ? (
                    <Loader2 className="h-5 w-5 shrink-0 animate-spin text-primary" aria-label="جاري تحميل السيرفرات" />
                  ) : null}
                </div>
                {streaming.length > 0 ? (
                  <div className="flex flex-wrap justify-end gap-2 md:gap-2.5">
                    {streaming.map((server, idx) => {
                      const isActive = activeUrl === server.url;
                      return (
                        <button
                          key={`stream-${server.name}-${idx}-${server.url}`}
                          type="button"
                          disabled={serversLoading || streamSwitchBusy}
                          onClick={() => {
                            void handleStreamSelect(server, idx);
                          }}
                          className={cn(
                            "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-black tracking-tight transition-all duration-300 border",
                            (serversLoading || streamSwitchBusy) && "opacity-60 cursor-wait",
                            isActive
                              ? "bg-[#880808] text-white border-[#660606] shadow-[0_0_28px_rgba(136,8,8,0.55)] ring-2 ring-[#880808]/50"
                              : "bg-zinc-950/80 text-zinc-200 border-primary/35 hover:border-primary hover:bg-primary/15 hover:text-white hover:shadow-[0_0_18px_rgba(136,8,8,0.25)]"
                          )}
                        >
                          <Play className="h-4 w-4 shrink-0 fill-current opacity-95" aria-hidden />
                          {server.name?.trim() || `سيرفر ${idx + 1}`}
                        </button>
                      );
                    })}
                  </div>
                ) : !serversLoading && effectiveServers.length > 0 ? (
                  <p className="text-xs text-zinc-500 font-medium text-right">
                    لم نتمكن من تصنيف سيرفرات البث تلقائياً — جرّب روابط التحميل أدناه إن وُجدت.
                  </p>
                ) : !serversLoading && effectiveServers.length === 0 ? (
                  <p className="text-xs text-zinc-500 font-medium text-right">
                    {serversError
                      ? "تعذّر تحميل السيرفرات من المصدر — تمت المحاولة باستخدام بيانات الكتالوج المحلية إن وُجدت."
                      : "لا توجد سيرفرات — شغّل scripts/fetch-full-catalog.mjs لتحميل روابط المشاهدة."}
                  </p>
                ) : null}
              </div>

              {/* Download links — directly under watching servers; pill buttons + download icon */}
              {downloads.length > 0 ? (
                <div className="space-y-3 border-t border-white/5 pt-5" dir="rtl">
                  <h3 className="text-right text-base md:text-lg font-black text-white tracking-tight">
                    روابط التحميل
                  </h3>
                  <p className="text-[11px] text-zinc-500 font-medium text-right -mt-1">
                    تُفتح في تبويب جديد
                  </p>
                  <div className="flex flex-wrap justify-end gap-2 md:gap-2.5">
                    {downloads.map((server, idx) => (
                      <a
                        key={`dl-${server.name}-${idx}-${server.url}`}
                        href={server.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                          "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-black tracking-tight transition-all duration-300 border",
                          "bg-zinc-950/70 text-zinc-200 border-white/10 hover:border-primary/45 hover:text-white",
                          "hover:bg-primary/10 hover:shadow-[0_0_20px_rgba(136,8,8,0.2)]"
                        )}
                      >
                        <Download className="h-4 w-4 shrink-0 text-primary/90" aria-hidden />
                        {server.name?.trim() || `تحميل ${idx + 1}`}
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}
            </section>

            <div
              className={cn(
                "rounded-2xl overflow-visible bg-black border shadow-2xl transition-[box-shadow,border-color] duration-300",
                hasStream
                  ? "border-primary/25 shadow-[0_0_36px_rgba(136,8,8,0.18)]"
                  : "aspect-video border-white/10"
              )}
            >
              {hasStream ? (
                <VideoPlayer key={activeUrl} url={activeUrl} />
              ) : (
                <div className="flex min-h-[220px] w-full flex-col items-center justify-center gap-3 bg-[#0a0a0d] px-6 text-center">
                  <p className="text-zinc-400 text-sm md:text-base font-bold leading-relaxed max-w-md" dir="rtl">
                    {streaming.length === 0 && downloads.length > 0
                      ? "لا توجد سيرفرات بث مضمّنة — استخدم روابط التحميل أعلاه لفتح الرابط في تبويب جديد."
                      : streaming.length === 0
                        ? "لا توجد سيرفرات بث لهذه الحلقة حالياً."
                        : "يرجى اختيار سيرفر مشاهدة من الأعلى"}
                  </p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="order-2 sm:order-1">
                {prevHref ? (
                  <Link
                    href={prevHref}
                    className="flex w-full items-center justify-center gap-2 py-3.5 px-3 rounded-full font-bold text-sm text-zinc-200 bg-[#111114] border border-white/5 hover:border-primary/40 hover:text-white hover:shadow-[0_0_20px_rgba(136,8,8,0.2)] transition-all duration-200"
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
                    className="flex w-full items-center justify-center gap-2 py-3.5 px-3 rounded-full font-bold text-sm text-zinc-200 bg-[#111114] border border-white/5 hover:border-primary/40 hover:text-white hover:shadow-[0_0_20px_rgba(136,8,8,0.2)] transition-all duration-200"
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
