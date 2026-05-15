"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { JikanRatingItem } from "@/lib/jikanRatingItem";

const CHUNK = 20;

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/**
 * Batch-fetch Jikan scores for catalog rows. Scores come only from
 * jikan-ratings-cache.json and the Jikan API (never from catalog `rating`).
 */
export function useJikanRatings(items: JikanRatingItem[], enabled = true) {
  const [scores, setScores] = useState<Record<string, number | null>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const key = useMemo(
    () =>
      items
        .map((i) => `${i.slug}:${i.mal_page ?? ""}:${i.name_en ?? ""}:${i.name ?? ""}:${i.name_ar ?? ""}`)
        .sort()
        .join("|"),
    [items],
  );

  useEffect(() => {
    const snapshot = items;
    if (!enabled || snapshot.length === 0) return;

    let cancelled = false;
    setLoading(true);
    setError(false);
    setScores({});

    (async () => {
      try {
        for (const part of chunk(snapshot, CHUNK)) {
          const res = await fetch("/api/jikan/ratings", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items: part }),
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = (await res.json()) as { scores?: Record<string, number | null> };
          const patch: Record<string, number | null> = {};
          for (const row of part) {
            const s = row.slug;
            const v = data.scores?.[s];
            patch[s] = v === undefined ? null : v;
          }
          if (!cancelled) {
            setScores((prev) => ({ ...prev, ...patch }));
          }
        }
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [enabled, key, items]);

  const getScore = useCallback((slug: string): number | null => {
    const v = scores[slug];
    return typeof v === "number" && v > 0 ? v : null;
  }, [scores]);

  const isScorePending = useCallback(
    (slug: string) => loading && !Object.prototype.hasOwnProperty.call(scores, slug),
    [loading, scores],
  );

  return { scores, loading, error, getScore, isScorePending };
}
