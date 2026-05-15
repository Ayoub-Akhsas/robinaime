"use client";

import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Calendar, Search, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import AnimeCard from "@/components/ui/AnimeCard";
import type { Anime } from "@/lib/api";
import { useJikanRatings } from "@/hooks/useJikanRatings";
import type { JikanRatingItem } from "@/lib/jikanRatingItem";

interface Day {
  id: string;
  label: string;
  key: number;
}

interface DayTabsProps {
  days: Day[];
  grouped: Record<string, Anime[]>;
}

export default function DayTabs({ days, grouped }: DayTabsProps) {
  const [activeDayId, setActiveDayId] = useState<string>(() => {
    const todayIndex = new Date().getDay();
    return days.find((d) => d.key === todayIndex)?.id || "saturday";
  });

  const filteredAnimes = grouped[activeDayId] || [];

  const jikanItems: JikanRatingItem[] = useMemo(() => {
    const map = new Map<string, JikanRatingItem>();
    for (const arr of Object.values(grouped)) {
      for (const a of arr) {
        map.set(a.slug, {
          slug: a.slug,
          mal_page: a.mal_page,
          name_en: a.name_en,
          name: a.name,
          name_ar: a.name_ar,
        });
      }
    }
    return [...map.values()];
  }, [grouped]);

  const { getScore, isScorePending } = useJikanRatings(jikanItems, jikanItems.length > 0);

  return (
    <>
      {/* Header */}
      <div className="relative pt-28 pb-12 px-4 md:px-8 border-b border-white/5 bg-gradient-to-b from-zinc-900/50 to-transparent">
        <div className="max-w-7xl mx-auto text-center space-y-4">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-black uppercase tracking-widest"
          >
            <Calendar className="w-4 h-4" />
            جدول المواعيد الإسبوعي
          </motion.div>

          <motion.h1
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-4xl md:text-6xl font-black text-white tracking-tighter"
          >
            مواعيد <span className="text-primary drop-shadow-[0_0_20px_rgba(136,8,8,0.5)]">البث المباشر</span>
          </motion.h1>

          <motion.p className="text-zinc-500 max-w-xl mx-auto text-sm font-medium">
            عرض مباشر لمواعيد صدور الحلقات الجديدة بناءً على بيانات الأنمي الحالية.
          </motion.p>
        </div>
      </div>

      {/* Tabs / Day Navigation */}
      <div className="sticky top-[64px] z-40 bg-zinc-950/90 backdrop-blur-xl border-b border-white/5 shadow-2xl">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-2 px-4 overflow-x-auto no-scrollbar py-5">
            {days.map((day) => {
              const isActive = activeDayId === day.id;
              return (
                <button
                  key={day.id}
                  onClick={() => setActiveDayId(day.id)}
                  className={cn(
                    "flex-shrink-0 px-8 py-3 rounded-2xl font-black text-sm transition-all duration-300 relative group",
                    isActive
                      ? "text-primary bg-primary/10 border-primary/20"
                      : "text-zinc-500 hover:text-zinc-300 bg-white/5 border-transparent"
                  )}
                >
                  {day.label}
                  {isActive && (
                    <motion.div
                      layoutId="activeGlow"
                      className="absolute inset-0 rounded-2xl border-2 border-primary shadow-[0_0_20px_rgba(136,8,8,0.4)] pointer-events-none"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Grid Content */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-12">
        <AnimatePresence mode="wait">
          {filteredAnimes.length > 0 ? (
            <motion.div
              key={activeDayId}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6 md:gap-8"
            >
              {filteredAnimes.map((anime, index) => {
                const score = getScore(anime.slug);
                return (
                <div key={anime.id || index} className="relative group">
                  <AnimeCard
                    anime={anime}
                    index={index}
                    displayRating={score}
                    ratingPending={isScorePending(anime.slug)}
                  />

                  {/* Status Overlay */}
                  <div className="absolute top-3 right-3 z-30 pointer-events-none">
                    <div className="px-2 py-1 bg-black/70 backdrop-blur-md border border-white/10 rounded-lg flex items-center gap-1.5 shadow-xl">
                      <Clock className="w-3 h-3 text-primary animate-pulse" />
                      <span className="text-[9px] font-black text-white uppercase tracking-tighter">
                        جديد اليوم
                      </span>
                    </div>
                  </div>
                </div>
                );
              })}
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-40 text-center space-y-6"
            >
              <div className="w-24 h-24 rounded-full bg-zinc-900 border border-white/5 flex items-center justify-center text-zinc-700 shadow-inner">
                <Search className="w-10 h-10" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-black text-zinc-100 uppercase tracking-tight">
                  لا توجد حلقات مجدولة لليوم
                </h3>
                <p className="text-zinc-500 max-w-xs mx-auto text-sm font-medium">
                  جرب تصفح يوم آخر لرؤية الأنميات المجدولة للبث.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <style jsx global>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </>
  );
}
