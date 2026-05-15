"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { Search, X, Play, Command } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import Fuse from "fuse.js";
import localAnimes from "@/data/animes.json";
import type { Anime } from "@/lib/api";
import { cn } from "@/lib/utils";

const TYPE_MAP: Record<string, string> = {
  "10": "TV",
  "13": "Movie",
  "14": "Special",
  "12": "OVA",
  "11": "ONA",
};

interface SearchBarProps {
  /** Pill-shaped inline bar for the main navbar (Moviebox-style). */
  variant?: "default" | "navbar";
  className?: string;
}

export default function SearchBar({ variant = "default", className }: SearchBarProps) {
  const isNavbar = variant === "navbar";
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const fuse = useMemo(() => {
    return new Fuse(localAnimes as unknown as Anime[], {
      keys: ["name", "name_en", "name_ar", "slug"],
      threshold: 0.35,
      distance: 100,
      includeMatches: true,
      minMatchCharLength: 2,
    });
  }, []);

  const results = useMemo(() => {
    if (query.trim().length <= 1) return [];
    return fuse.search(query).slice(0, 10).map((r) => r.item);
  }, [query, fuse]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setIsOpen(true);
        setTimeout(() => inputRef.current?.focus(), 100);
      }
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className={cn("relative z-50 flex items-center", className)}>
      {/* Search Toggle Button / Indicator */}
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) setTimeout(() => inputRef.current?.focus(), 100);
        }}
        className={cn(
          "flex w-full items-center gap-2.5 transition-all group",
          isNavbar
            ? "h-10 rounded-full border border-white/10 bg-zinc-900/65 px-4 hover:border-white/20 hover:bg-zinc-900/85"
            : "gap-3 rounded-xl border border-white/5 bg-zinc-900/50 px-4 py-2 hover:border-white/10",
        )}
      >
        <Search className="h-4 w-4 shrink-0 text-zinc-500 transition-colors group-hover:text-primary" />
        <span
          className={cn(
            "truncate text-sm text-zinc-500 transition-colors group-hover:text-zinc-300",
            isNavbar ? "flex-1 text-start" : "hidden lg:inline",
          )}
        >
          {isNavbar ? "بحث..." : "بحث عن أنمي..."}
        </span>
        {!isNavbar && (
          <div className="hidden lg:flex items-center gap-1 px-1.5 py-0.5 rounded border border-white/10 bg-zinc-800/50 text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
            <Command className="w-2.5 h-2.5" /> K
          </div>
        )}
        {isNavbar && (
          <kbd className="hidden sm:inline-flex shrink-0 items-center gap-0.5 rounded-md border border-white/10 bg-zinc-800/60 px-1.5 py-0.5 text-[10px] font-bold text-zinc-500">
            <Command className="h-2.5 w-2.5" />K
          </kbd>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            className={cn(
              "absolute top-full z-50 mt-2 glass-panel overflow-hidden rounded-2xl border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] backdrop-blur-2xl",
              isNavbar
                ? "inset-x-0 w-full min-w-[280px] origin-top"
                : "end-0 w-[320px] md:w-[400px] origin-top-end",
            )}
          >
            {/* Input Bar */}
            <div className="flex items-center px-4 h-14 border-b border-white/5">
              <Search className="w-5 h-5 text-primary shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ماذا تبحث؟"
                className="w-full bg-transparent border-none outline-none text-white px-4 text-sm placeholder:text-zinc-500 font-medium"
              />
              {query && (
                <button onClick={() => setQuery("")} className="p-1 hover:bg-white/5 rounded-full transition-colors">
                  <X className="w-4 h-4 text-zinc-500 hover:text-white" />
                </button>
              )}
            </div>

            {/* Results List */}
            <div className="max-h-[70vh] overflow-y-auto hide-scrollbar p-2">
              {query.length > 1 ? (
                results.length > 0 ? (
                  <div className="space-y-1">
                    <p className="px-3 py-2 text-[10px] font-black text-zinc-500 uppercase tracking-widest">نتائج مطابقة</p>
                    {results.map((anime) => (
                      <Link
                        key={anime.id}
                        href={`/anime/${anime.slug}`}
                        onClick={() => {
                          setIsOpen(false);
                          setQuery("");
                        }}
                        className="flex items-center gap-4 p-2 rounded-xl hover:bg-white/5 transition-all group"
                      >
                        <div className="w-14 h-20 rounded-lg overflow-hidden shrink-0 relative bg-zinc-800 shadow-lg border border-white/5">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={anime.image || "https://placehold.co/100x150/18181b/3f3f46?text=No+Image"}
                            alt={anime.name_en || anime.name}
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Play className="w-5 h-5 text-white fill-white" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <h4 className="text-sm font-bold text-white line-clamp-1 group-hover:text-primary transition-colors">
                            {anime.name_en || anime.name}
                          </h4>
                          {anime.name_ar && (
                            <p className="text-[11px] text-zinc-500 line-clamp-1" dir="rtl">{anime.name_ar}</p>
                          )}
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-black px-2 py-0.5 bg-zinc-800 rounded border border-white/5 text-zinc-400">
                              {TYPE_MAP[anime.type] || anime.type || "TV"}
                            </span>
                            <span className="text-[10px] font-bold text-zinc-500">
                              {anime.status === "Completed" ? "مكتمل" : "مستمر"}
                            </span>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center space-y-2">
                    <div className="w-12 h-12 bg-zinc-900 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/5 text-zinc-600">
                      <Search className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-bold text-white">لا توجد نتائج</p>
                    <p className="text-xs text-zinc-500 px-8">جرّب عنواناً آخر.</p>
                  </div>
                )
              ) : (
                <div className="p-12 text-center text-zinc-500">
                   <p className="text-xs font-medium">اكتب حرفين على الأقل للبحث...</p>
                </div>
              )}
            </div>
            
            {/* Footer */}
            <div className="px-4 py-3 bg-zinc-900/50 border-t border-white/5 flex items-center justify-between text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
              <span>{results.length} نتيجة</span>
              <div className="flex items-center gap-1">
                <span className="px-1.5 py-0.5 rounded bg-zinc-800 border border-white/5">ESC</span>
                <span>للإغلاق</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
