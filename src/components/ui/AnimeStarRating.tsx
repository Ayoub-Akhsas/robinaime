"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface AnimeStarRatingProps {
  /** MAL-style score 0–10. */
  score: number | null;
  pending?: boolean;
  className?: string;
}

/** Five-star display from a 0–10 score (2 points per star). */
export default function AnimeStarRating({ score, pending, className }: AnimeStarRatingProps) {
  if (pending && (score == null || score <= 0)) {
    return (
      <div className={cn("flex items-center gap-2", className)} aria-hidden>
        <div className="flex gap-0.5">
          {[...Array(5)].map((_, i) => (
            <span key={i} className="h-4 w-4 rounded bg-zinc-600/80 animate-pulse" />
          ))}
        </div>
        <span className="h-4 w-10 rounded bg-zinc-600/80 animate-pulse" />
      </div>
    );
  }

  if (score == null || score <= 0) return null;

  const outOfFive = Math.min(5, Math.max(0, score / 2));

  return (
    <div
      className={cn("flex items-center gap-2.5", className)}
      dir="ltr"
      aria-label={`التقييم ${score.toFixed(1)} من 10`}
    >
      <div className="flex items-center gap-0.5">
        {[0, 1, 2, 3, 4].map((i) => {
          const fill = Math.min(1, Math.max(0, outOfFive - i));
          const isFull = fill >= 0.85;
          const isHalf = !isFull && fill >= 0.2;
          return (
            <span key={i} className="relative h-5 w-5 shrink-0">
              <Star className="absolute inset-0 h-5 w-5 text-zinc-600/80" strokeWidth={1.5} />
              {(isFull || isHalf) && (
                <span
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: isFull ? "100%" : "50%" }}
                >
                  <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" strokeWidth={1.5} />
                </span>
              )}
            </span>
          );
        })}
      </div>
      <span className="text-sm font-black tabular-nums text-yellow-400/95">{score.toFixed(1)}</span>
    </div>
  );
}
