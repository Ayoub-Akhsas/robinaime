"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { Search, X, Loader2, Play, Command } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "@/i18n/routing";
import Fuse from "fuse.js";
import { cn } from "@/lib/utils";
import localAnimes from "@/data/animes.json";

// New-schema `type` is already a human label ("TV"/"Movie"/...). Legacy-converted
// rows may still hold a numeric ID; this map keeps the badge readable in both cases.
const TYPE_MAP: Record<string, string> = {
  "10": "TV",
  "13": "Movie",
  "14": "Special",
  "12": "OVA",
  "11": "ONA",
};

export default function SearchBar() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Initialize Fuse index once
  const fuse = useMemo(() => {
    return new Fuse(localAnimes, {
      keys: ["name", "name_en", "name_ar", "slug"],
      threshold: 0.35,
      distance: 100,
      includeMatches: true,
      minMatchCharLength: 2,
    });
  }, []);

  // Keyboard shortcut Ctrl+K or Cmd+K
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

  // Handle click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Instant fuzzy search
  useEffect(() => {
    if (query.trim().length > 1) {
      const searchResults = fuse.search(query).slice(0, 10);
      setResults(searchResults.map(r => r.item));
    } else {
      setResults([]);
    }
  }, [query, fuse]);

  return (
    <div ref={containerRef} className="relative z-50 flex items-center">
      {/* Search Toggle Button / Indicator */}
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) setTimeout(() => inputRef.current?.focus(), 100);
        }}
        className="flex items-center gap-3 px-4 py-2 rounded-xl bg-zinc-900/50 border border-white/5 hover:border-white/10 transition-all group"
      >
        <Search className="w-4 h-4 text-zinc-400 group-hover:text-primary transition-colors" />
        <span className="text-sm text-zinc-500 group-hover:text-zinc-300 transition-colors hidden lg:inline">Search anime...</span>
        <div className="hidden lg:flex items-center gap-1 px-1.5 py-0.5 rounded border border-white/10 bg-zinc-800/50 text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
          <Command className="w-2.5 h-2.5" /> K
        </div>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            className="absolute right-0 top-0 mt-[-6px] w-[320px] md:w-[400px] glass-panel rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/10 origin-top-right backdrop-blur-2xl"
          >
            {/* Input Bar */}
            <div className="flex items-center px-4 h-14 border-b border-white/5">
              <Search className="w-5 h-5 text-primary shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="What are you looking for?"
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
                    <p className="px-3 py-2 text-[10px] font-black text-zinc-500 uppercase tracking-widest">Matching Results</p>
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
                              {anime.status === "Completed" ? "Completed" : "Ongoing"}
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
                    <p className="text-sm font-bold text-white">No matches found</p>
                    <p className="text-xs text-zinc-500 px-8">We couldn't find anything matching your search. Try a different title.</p>
                  </div>
                )
              ) : (
                <div className="p-12 text-center text-zinc-500">
                   <p className="text-xs font-medium">Type at least 2 characters to start searching...</p>
                </div>
              )}
            </div>
            
            {/* Footer */}
            <div className="px-4 py-3 bg-zinc-900/50 border-t border-white/5 flex items-center justify-between text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
              <span>{results.length} results found</span>
              <div className="flex items-center gap-1">
                <span className="px-1.5 py-0.5 rounded bg-zinc-800 border border-white/5">ESC</span>
                <span>to close</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
