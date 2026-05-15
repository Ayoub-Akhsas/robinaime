#!/usr/bin/env node
/**
 * scripts/warm-up-jikan-cache.mjs
 *
 * Pre-fetch Jikan (MAL) scores for the full local catalog and merge into
 *   src/data/jikan-ratings-cache.json
 *
 * - Reads src/data/animes.json + existing jikan-ratings-cache.json
 * - Queues rows missing a positive cached score (by slug / mal_id keys)
 * - 1000 ms delay between each Jikan HTTP request (rate limit safety)
 * - Flushes cache every 10 successful score writes
 * - MAL id from mal_page when possible; otherwise title search (same idea as API route)
 *
 * Usage:
 *   node scripts/warm-up-jikan-cache.mjs
 *
 * Pure ESM, Node 18+, global fetch.
 */

import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const ANIME_JSON = path.join(ROOT, "src", "data", "animes.json");
const CACHE_JSON = path.join(ROOT, "src", "data", "jikan-ratings-cache.json");

const DELAY_MS = 1000;
const SAVE_EVERY_SUCCESSES = 10;

/** @param {number} ms */
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/** @param {string | undefined | null} malPage */
function extractMalIdFromMalPage(malPage) {
  const m = String(malPage || "").match(/myanimelist\.net\/anime\/(\d+)/i);
  return m?.[1] ?? null;
}

/** @param {string} slug */
function slugKey(slug) {
  return `s:${slug}`;
}
/** @param {string} id */
function malKey(id) {
  return `m:${id}`;
}

/**
 * @param {Record<string, number>} cache
 * @param {string} slug
 * @param {string | null} malId
 * @returns {number | undefined}
 */
function readCacheScore(cache, slug, malId) {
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

/**
 * @param {Record<string, number>} cache
 * @param {string} slug
 * @param {string | null} malId
 * @param {number} score
 */
function writeCacheEntry(cache, slug, malId, score) {
  cache[slugKey(slug)] = score;
  if (malId) cache[malKey(malId)] = score;
}

/** @param {unknown} v */
function parseScore(v) {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(",", "."));
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(10, Math.round(n * 100) / 100);
}

/** @param {string} malId */
async function fetchJikanByMalId(malId) {
  const url = `https://api.jikan.moe/v4/anime/${encodeURIComponent(malId)}`;
  const res = await fetch(url);
  if (!res.ok) return 0;
  const body = await res.json();
  return parseScore(body?.data?.score);
}

/** @param {string} q */
async function fetchJikanByTitle(q) {
  const trimmed = q.trim();
  if (trimmed.length < 2) return 0;
  const url = `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(trimmed)}&limit=1&order_by=members`;
  const res = await fetch(url);
  if (!res.ok) return 0;
  const body = await res.json();
  const first = body?.data?.[0];
  return parseScore(first?.score);
}

/**
 * One outbound Jikan call when mal_id exists; otherwise one title search (if query long enough).
 * @param {{ malId: string | null, name_en?: string, name?: string, name_ar?: string }} row
 */
async function resolveScore(row) {
  if (row.malId) {
    return fetchJikanByMalId(row.malId);
  }
  const q = (row.name_en || row.name || row.name_ar || "").trim();
  if (q.length < 2) return 0;
  return fetchJikanByTitle(q);
}

/**
 * @param {number} current 1-based index into work queue
 * @param {number} total
 */
function formatProgressLine(current, total) {
  const width = 28;
  const ratio = total > 0 ? current / total : 0;
  const filled = Math.min(width, Math.round(ratio * width));
  const bar = `${"#".repeat(filled)}${"-".repeat(width - filled)}`;
  return `[${bar}]`;
}

async function main() {
  const rawAnime = await fs.readFile(ANIME_JSON, "utf8");
  const animes = JSON.parse(rawAnime);
  if (!Array.isArray(animes)) {
    console.error("animes.json: expected top-level array");
    process.exit(1);
  }

  /** @type {Record<string, number>} */
  let cache = {};
  try {
    const rawCache = await fs.readFile(CACHE_JSON, "utf8");
    const parsed = JSON.parse(rawCache);
    if (parsed && typeof parsed === "object") cache = { ...parsed };
  } catch {
    cache = {};
  }

  /** @type {{ slug: string, malId: string | null, name_en?: string, name?: string, name_ar?: string }[]} */
  const missing = [];
  for (const a of animes) {
    const slug = String(a?.slug ?? "").trim();
    if (!slug) continue;
    const malId = extractMalIdFromMalPage(a?.mal_page);
    const existing = readCacheScore(cache, slug, malId);
    if (existing != null && existing > 0) continue;
    missing.push({
      slug,
      malId,
      name_en: a?.name_en,
      name: a?.name,
      name_ar: a?.name_ar,
    });
  }

  missing.sort((x, y) => x.slug.localeCompare(y.slug));

  const total = missing.length;
  console.log(`Jikan warm-up: ${total} title(s) need a cached score (catalog ${animes.length} rows).`);
  if (total === 0) {
    console.log("Nothing to do — cache already covers all catalog slugs with positive scores.");
    return;
  }

  let successSinceSave = 0;
  let successes = 0;
  let failures = 0;

  const saveNow = async (label) => {
    await fs.mkdir(path.dirname(CACHE_JSON), { recursive: true });
    await fs.writeFile(CACHE_JSON, JSON.stringify(cache, null, 2), "utf8");
    console.log(`  … disk write (${label})`);
  };

  const onSigInt = () => {
    try {
      fsSync.mkdirSync(path.dirname(CACHE_JSON), { recursive: true });
      fsSync.writeFileSync(CACHE_JSON, JSON.stringify(cache, null, 2), "utf8");
      console.error("\nInterrupted — cache flushed to disk.");
    } catch (e) {
      console.error("\nInterrupted — failed to save cache:", e?.message || e);
    }
    process.exit(130);
  };
  process.once("SIGINT", onSigInt);

  for (let i = 0; i < missing.length; i++) {
    if (i > 0) await sleep(DELAY_MS);

    const row = missing[i];
    const n = i + 1;
    const bar = formatProgressLine(n, total);
    const mode = row.malId ? `MAL ${row.malId}` : "title";
    process.stdout.write(`\r${bar} Fetching ${n}/${total} — ${row.slug} (${mode})   `);

    let score = 0;
    try {
      score = await resolveScore(row);
    } catch (e) {
      console.error(`\n  ✗ ${row.slug}: ${e?.message || e}`);
    }

    if (score > 0) {
      writeCacheEntry(cache, row.slug, row.malId, score);
      successes++;
      successSinceSave++;
      if (successSinceSave >= SAVE_EVERY_SUCCESSES) {
        await saveNow(`${SAVE_EVERY_SUCCESSES} successes`);
        successSinceSave = 0;
      }
    } else {
      failures++;
    }
  }

  process.off("SIGINT", onSigInt);
  process.stdout.write("\n");

  if (successSinceSave > 0) {
    await saveNow("final partial batch");
  } else {
    await saveNow("final");
  }

  console.log(`\nDone. Resolved scores: ${successes}, still missing / zero: ${failures}, queue was ${total}.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
