import type { Server } from "@/lib/api";

const EPISODE_DETAIL_BASE =
  "https://witanime.pics/wp-json/custom-api/blue/ldo/frum/chd/not/loaded/v1/episode";

/** Upstream may return the post as root JSON or under `.data`. */
function pickEpisodeNode(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (o.meta && typeof o.meta === "object") return o;
  const inner = o.data;
  if (inner && typeof inner === "object") {
    const d = inner as Record<string, unknown>;
    if (d.meta && typeof d.meta === "object") return d;
  }
  return null;
}

/**
 * Extract `{ name, url }[]` from the WitAnime per-episode JSON (same buckets as fetch-full-catalog.mjs).
 */
export function serversFromEpisodeApiPayload(raw: unknown): Server[] {
  const ep = pickEpisodeNode(raw);
  if (!ep) return [];
  const meta = ep.meta as Record<string, unknown>;
  const keys = ["servers", "dhd", "dsd", "dfhd", "dld"] as const;
  const out: Server[] = [];
  for (const key of keys) {
    const arr = meta[key];
    if (!Array.isArray(arr)) continue;
    for (const item of arr) {
      if (!item || typeof item !== "object") continue;
      const row = item as Record<string, unknown>;
      const name = String(row.name ?? row.label ?? row.title ?? "Server").trim();
      const url = String(row.url ?? row.link ?? row.src ?? "").trim();
      if (url) out.push({ name: name || "Server", url });
    }
  }
  return out;
}

export function episodeDetailUrl(episodeId: number): string {
  return `${EPISODE_DETAIL_BASE}/${episodeId}`;
}
