import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import type { JikanRatingItem } from "@/lib/jikanRatingItem";
import { extractMalIdFromMalPage } from "@/lib/jikanRatingItem";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const CACHE_FILE = path.join(process.cwd(), "src", "data", "jikan-ratings-cache.json");
const MAX_ITEMS = 24;
const JIKAN_STAGGER_MS = 80;

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

type DiskCache = Record<string, number>;

function slugKey(slug: string) {
  return `s:${slug}`;
}
function malKey(id: string) {
  return `m:${id}`;
}

function readCacheEntry(cache: DiskCache, slug: string, malId: string | null): number | undefined {
  const sk = cache[slugKey(slug)];
  if (typeof sk === "number" && sk > 0) return sk;
  if (malId) {
    const mk = cache[malKey(malId)];
    if (typeof mk === "number" && mk > 0) return mk;
    const legacy = cache[malId];
    if (typeof legacy === "number" && legacy > 0) return legacy;
  }
  return undefined;
}

function writeCacheEntry(cache: DiskCache, slug: string, malId: string | null, score: number) {
  cache[slugKey(slug)] = score;
  if (malId) cache[malKey(malId)] = score;
}

async function loadDiskCache(): Promise<DiskCache> {
  try {
    const raw = await fs.readFile(CACHE_FILE, "utf8");
    const o = JSON.parse(raw) as unknown;
    return o && typeof o === "object" ? { ...(o as DiskCache) } : {};
  } catch {
    return {};
  }
}

async function saveDiskCache(cache: DiskCache) {
  try {
    await fs.mkdir(path.dirname(CACHE_FILE), { recursive: true });
    await fs.writeFile(CACHE_FILE, JSON.stringify(cache, null, 2), "utf8");
  } catch {
    /* ignore persistence errors */
  }
}

function parseScore(v: unknown): number {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(",", "."));
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(10, Math.round(n * 100) / 100);
}

async function fetchJikanByMalId(malId: string): Promise<number> {
  const url = `https://api.jikan.moe/v4/anime/${encodeURIComponent(malId)}`;
  const res = await fetch(url, { next: { revalidate: 0 } });
  if (!res.ok) return 0;
  const body = (await res.json()) as { data?: { score?: number | null } };
  return parseScore(body?.data?.score);
}

async function fetchJikanByTitle(q: string): Promise<number> {
  const trimmed = q.trim();
  if (trimmed.length < 2) return 0;
  const url =
    `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(trimmed)}&limit=1&order_by=members`;
  const res = await fetch(url, { next: { revalidate: 0 } });
  if (!res.ok) return 0;
  const body = (await res.json()) as { data?: { score?: number | null }[] };
  const first = body?.data?.[0];
  return parseScore(first?.score);
}

export async function POST(req: Request) {
  let items: JikanRatingItem[] = [];
  try {
    const json = (await req.json()) as { items?: JikanRatingItem[] };
    items = Array.isArray(json.items) ? json.items : [];
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  if (items.length === 0) {
    return NextResponse.json({ scores: {} as Record<string, number | null> });
  }
  if (items.length > MAX_ITEMS) {
    return NextResponse.json({ error: "too_many_items", max: MAX_ITEMS }, { status: 400 });
  }

  const disk = await loadDiskCache();
  const out: Record<string, number | null> = {};
  let mutated = false;
  let network = 0;

  for (let i = 0; i < items.length; i++) {
    const it = items[i]!;
    const slug = String(it.slug || "").trim();
    if (!slug) continue;

    const malId = extractMalIdFromMalPage(it.mal_page);
    const cached = readCacheEntry(disk, slug, malId);
    if (cached != null && cached > 0) {
      out[slug] = cached;
      continue;
    }

    if (network > 0) await sleep(JIKAN_STAGGER_MS);
    let score = 0;
    try {
      if (malId) {
        score = await fetchJikanByMalId(malId);
        network++;
      } else {
        const q = (it.name_en || it.name || it.name_ar || "").trim();
        if (q) {
          score = await fetchJikanByTitle(q);
          network++;
        }
      }
    } catch {
      score = 0;
    }

    if (score > 0) {
      out[slug] = score;
      writeCacheEntry(disk, slug, malId, score);
      mutated = true;
    } else {
      out[slug] = null;
    }
  }

  if (mutated) void saveDiskCache(disk);

  return NextResponse.json({ scores: out });
}
