"use client";

import { cn } from "@/lib/utils";

interface AnimeRatingPillProps {
  score: number | null;
  /** True while Jikan batch is in flight and this card has no score yet. */
  pending?: boolean;
  className?: string;
}

/**
 * Compact MAL-style score for poster overlays (⭐ 8.7).
 */
export default function AnimeRatingPill({ score, pending, className }: AnimeRatingPillProps) {
  if (pending && score == null) {
    return (
      <div
        className={cn(
          "pointer-events-none inline-flex items-center gap-1 rounded-lg border border-white/10 bg-black/55 px-2 py-0.5 backdrop-blur-md",
          className,
        )}
        aria-hidden
      >
        <span className="h-3 w-8 rounded bg-zinc-600/80 animate-pulse" />
      </div>
    );
  }

  if (score == null || score <= 0) return null;

  return (
    <div
      className={cn(
        "pointer-events-none inline-flex items-center gap-1 rounded-lg border border-white/10 bg-black/65 px-2 py-0.5 text-[11px] font-black tabular-nums text-white shadow-lg backdrop-blur-md",
        className,
      )}
      dir="ltr"
    >
      <span className="text-yellow-400" aria-hidden>
        ⭐
      </span>
      <span>{score.toFixed(1)}</span>
    </div>
  );
}
