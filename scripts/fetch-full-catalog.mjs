#!/usr/bin/env node
/**
 * scripts/fetch-full-catalog.mjs
 *
 * Discover → Fetch → Merge → Write the full WitAnime/WordPress catalog into
 *   src/data/animes.json   (or src/data/animes.dry-run.json under --dry-run)
 *
 * Custom API endpoints (v1 + episode detail):
 *   Search:          GET  {CUSTOM}/search-anime?search={query}
 *   Details:         GET  {CUSTOM}/anime-details/{slug}
 *   Episode IDs:     GET  {CUSTOM}/anime-episodes/green/blue/ldu/{slug}
 *   Episode detail:  GET  {API_ROOT}custom-api/blue/ldo/frum/chd/not/loaded/v1/episode/{id}
 *                    → servers[], screenshot, episode_number (looped per ID)
 *
 * Optional: --write-meta → src/data/meta.json (route map + run statistics; large).
 *
 * Usage:
 *   node scripts/fetch-full-catalog.mjs
 *   node scripts/fetch-full-catalog.mjs --dry-run
 *   node scripts/fetch-full-catalog.mjs --write-meta
 *   node scripts/fetch-full-catalog.mjs --slug=naruto
 *   node scripts/fetch-full-catalog.mjs --limit=100
 *
 * --limit=N  Stop the /wp/v2/anime pagination after the first N posts (in API order)
 *            and only enrich those N rows. The written JSON is merged with the
 *            existing file so other slugs are kept (CI-friendly partial refresh).
 *
 * Rate limits (defaults tuned for speed vs bans):
 *   BATCH_FETCH_DELAY_MS  — delay before each HTTP call at “catalog” pace (default 400).
 *                            Falls back to FETCH_DELAY_MS if set (legacy).
 *   EPISODE_DETAIL_DELAY_MS — delay between per-episode server fetches inside one anime (default 50).
 *   BATCH_DELAY_MS        — pause after each concurrent batch of animes finishes (default 400).
 *   ANIME_CONCURRENCY     — how many animes enrich in parallel (default 5).
 *   SAVE_EVERY_N          — flush animes.json every N completed enrichments (default 10).
 *
 * Pure ESM, Node 18+, no dependencies outside node:* + global fetch.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// ────────────────────────────────────────────────────────────────────────────────
// Configuration
// ────────────────────────────────────────────────────────────────────────────────

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

const API_ROOT    = 'https://witanime.you/wp-json/';
const WP_BASE     = `${API_ROOT}wp/v2`;
const CUSTOM_BASE = `${API_ROOT}custom-api/v1`;
/** Per-episode payload (servers + screenshot); not under /v1/. */
const EPISODE_DETAIL_BASE = `${API_ROOT}custom-api/blue/ldo/frum/chd/not/loaded/v1/episode`;

const BATCH_FETCH_DELAY_MS = parseInt(
  process.env.BATCH_FETCH_DELAY_MS || process.env.FETCH_DELAY_MS || '400',
  10,
);
const EPISODE_DETAIL_DELAY_MS = parseInt(process.env.EPISODE_DETAIL_DELAY_MS || '50', 10);
/** Pause after each parallel batch of animes (wall-clock spacing between bursts). */
const BATCH_DELAY_MS = parseInt(process.env.BATCH_DELAY_MS || '400', 10);
const ANIME_CONCURRENCY = Math.max(1, parseInt(process.env.ANIME_CONCURRENCY || '5', 10));
const SAVE_EVERY_N = Math.max(1, parseInt(process.env.SAVE_EVERY_N || '10', 10));

const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
                '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept':     'application/json,text/html;q=0.9,*/*;q=0.8',
};

// CLI flags
const ARGS        = process.argv.slice(2);
const DRY_RUN     = ARGS.includes('--dry-run');
const SINGLE_SLUG = (ARGS.find(a => a.startsWith('--slug=')) || '').split('=')[1] || null;
const VERBOSE     = ARGS.includes('--verbose') || !!process.env.VERBOSE;
// Skip the per-episode detail fetch (saves N requests per anime where N ≈ 12).
// Default: fetch episode details so the watch page actually has servers.
const SKIP_EPISODE_DETAILS = ARGS.includes('--skip-episode-details');
const WRITE_META           = ARGS.includes('--write-meta');

const _limitArg = (ARGS.find((a) => a.startsWith('--limit=')) || '').split('=')[1];
const FETCH_LIMIT = _limitArg ? Math.max(1, parseInt(_limitArg, 10) || 0) : null;

const OUTPUT_DIR  = path.join(__dirname, '..', 'src', 'data');
const ANIMES_PATH = path.join(OUTPUT_DIR, DRY_RUN ? 'animes.dry-run.json' : 'animes.json');
const META_PATH   = path.join(OUTPUT_DIR, DRY_RUN ? 'meta.dry-run.json'   : 'meta.json');

// Status / type IDs that the upstream returns as numeric strings inside arrays.
const STATUS_MAP = { '5': 'Completed', '4': 'Ongoing', '3': 'Upcoming' };
const TYPE_MAP   = { '10': 'TV', '13': 'Movie', '14': 'Special', '12': 'OVA', '11': 'ONA' };

// ────────────────────────────────────────────────────────────────────────────────
// Run statistics (printed in the summary; persisted only with --write-meta)
// ────────────────────────────────────────────────────────────────────────────────

const STATS = {
  startedAt:        Date.now(),
  routesDiscovered: [],                    // [{ route, namespace, methods }]
  routesUsed:       new Set(),             // urls without query string
  routesFailed:     new Map(),             // url → { attempts, lastError }
  totalAnimes:      0,
  fullyEnriched:    0,
  baseOnly:         0,
  metaKeysSeen:     new Set(),             // every term_meta key encountered
  taxonomiesFound:  new Map(),             // taxonomy slug → entry count
  schemaSurprises:  new Set(),             // term_meta keys not used in shaping
  cacheSkipped:     0,                    // animes skipped — episodes already had servers
};

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// ────────────────────────────────────────────────────────────────────────────────
// Network primitives
// ────────────────────────────────────────────────────────────────────────────────

/**
 * Retry-with-exponential-backoff fetch. Retries on:
 *   - thrown errors (DNS, ECONNRESET, fetch failed)
 *   - HTTP 429 (rate limited)
 *   - HTTP 5xx
 * Does NOT retry 4xx (other than 429); the caller decides what to do with them.
 */
async function fetchWithRetry(url, opts = {}, maxAttempts = 3) {
  let lastErr;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(url, {
        ...opts,
        headers: { ...BROWSER_HEADERS, ...(opts.headers || {}) },
      });
      if (res.status === 429 || (res.status >= 500 && res.status < 600)) {
        throw new Error(`HTTP ${res.status}`);
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt < maxAttempts) {
        const backoff = Math.min(1000 * (2 ** (attempt - 1)), 8000);
        if (VERBOSE) console.warn(`  ⚠ retry ${attempt}/${maxAttempts} for ${url} in ${backoff}ms (${err.message})`);
        await sleep(backoff);
      }
    }
  }
  STATS.routesFailed.set(stripQuery(url), {
    attempts:  maxAttempts,
    lastError: lastErr?.message ?? 'unknown',
  });
  throw lastErr;
}

/** Centralised JSON fetch with rate-limit, retries, and stat collection. */
async function fetchJson(url, { delayMs } = {}) {
  const delay = delayMs ?? BATCH_FETCH_DELAY_MS;
  await sleep(delay);
  try {
    const res = await fetchWithRetry(url);
    STATS.routesUsed.add(stripQuery(url));
    if (!res.ok) {
      return { ok: false, status: res.status };
    }
    const data = await res.json();
    return { ok: true, status: res.status, data, headers: res.headers };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

const stripQuery = (url) => url.split('?')[0];

// ────────────────────────────────────────────────────────────────────────────────
// Step 1 — Route discovery
// ────────────────────────────────────────────────────────────────────────────────

async function discoverRoutes() {
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('STEP 1 · Discovering routes from API index');
  console.log('═══════════════════════════════════════════════════════════════\n');

  const res = await fetchJson(API_ROOT);
  if (!res.ok || !res.data?.routes) {
    console.warn('⚠ Could not fetch API index — falling back to known routes only.\n');
    return [];
  }

  const entries = Object.entries(res.data.routes).map(([route, info]) => ({
    route,
    namespace: info.namespace || route.split('/').filter(Boolean)[0] || '',
    methods:   Array.isArray(info.methods) ? info.methods : [],
  }));
  STATS.routesDiscovered = entries;

  // Group by namespace for the printed map
  const byNs = new Map();
  for (const e of entries) {
    if (!byNs.has(e.namespace)) byNs.set(e.namespace, []);
    byNs.get(e.namespace).push(e.route);
  }

  console.log(`Found ${entries.length} routes across ${byNs.size} namespaces:\n`);
  const sortedNs = [...byNs.entries()].sort((a, b) => b[1].length - a[1].length);
  for (const [ns, list] of sortedNs) {
    console.log(`  ${ns}  (${list.length} routes)`);
    if (VERBOSE) {
      list.slice(0, 12).forEach(r => console.log(`    ${r}`));
      if (list.length > 12) console.log(`    ... and ${list.length - 12} more`);
    }
  }

  // Specifically highlight the two namespaces we care about
  console.log('\n  Filtered — routes likely to carry catalog data:');
  for (const e of entries) {
    if (/\/wp\/v2\/anime/.test(e.route) || /\/custom-api\/v1\//.test(e.route)) {
      console.log(`    ${e.methods.join(',').padEnd(8)}  ${e.route}`);
    }
  }
  console.log('');
  return entries;
}

// ────────────────────────────────────────────────────────────────────────────────
// Step 2 — Taxonomy maps (id → name)
// ────────────────────────────────────────────────────────────────────────────────

async function buildTaxonomyMap(taxonomy) {
  console.log(`📚  Building ${taxonomy} map...`);
  const map = new Map();
  let page = 1;
  while (true) {
    const url = `${WP_BASE}/${taxonomy}?per_page=100&page=${page}`;
    const res = await fetchJson(url);
    if (!res.ok) {
      if (page === 1) console.log(`   ✗ ${taxonomy} not available (status ${res.status || res.error})`);
      break;
    }
    if (!Array.isArray(res.data) || res.data.length === 0) break;
    for (const term of res.data) {
      map.set(String(term.id), { name: term.name, slug: term.slug, count: term.count });
    }
    if (res.data.length < 100) break;
    page++;
    if (DRY_RUN) break; // one page is enough to validate the route in dry-run
  }
  STATS.taxonomiesFound.set(taxonomy, map.size);
  console.log(`   ✓ ${map.size} ${taxonomy} entries`);
  return map;
}

// ────────────────────────────────────────────────────────────────────────────────
// PHP `serialize()` parser — copied from sync-animes.mjs.
// WordPress stores term_meta as PHP-serialized blobs; the s:L:"…" length is in
// BYTES, so a regex parser would mis-slice multibyte strings.
// ────────────────────────────────────────────────────────────────────────────────

function parsePhpSerializedArray(input) {
  if (Array.isArray(input)) return input;
  if (typeof input !== 'string' || !input.startsWith('a:')) return [];
  const buf = Buffer.from(input, 'utf8');
  const out = [];
  let i = buf.indexOf(0x7b /* { */);
  if (i === -1) return [];
  i++;
  while (i < buf.length && buf[i] !== 0x7d /* } */) {
    i = skipPhpToken(buf, i);
    if (i === -1 || buf[i] !== 0x3b /* ; */) break;
    i++;
    if (buf[i] === 0x73 /* s */) {
      i += 2;
      let len = 0;
      while (i < buf.length && buf[i] >= 0x30 && buf[i] <= 0x39) { len = len * 10 + (buf[i] - 0x30); i++; }
      if (buf[i] !== 0x3a) break; i++;
      if (buf[i] !== 0x22) break; i++;
      out.push(buf.slice(i, i + len).toString('utf8'));
      i += len;
      if (buf[i] !== 0x22) break; i++;
      if (buf[i] !== 0x3b) break; i++;
    } else {
      i = skipPhpToken(buf, i);
      if (i === -1) break;
      if (buf[i] === 0x3b) i++;
    }
  }
  return out;
}

function skipPhpToken(buf, start) {
  let i = start;
  if (i >= buf.length) return -1;
  const t = buf[i];
  if (t === 0x69 /* i */) {
    i += 2;
    while (i < buf.length && buf[i] !== 0x3b) i++;
    return i;
  }
  if (t === 0x73 /* s */) {
    i += 2;
    let len = 0;
    while (i < buf.length && buf[i] >= 0x30 && buf[i] <= 0x39) { len = len * 10 + (buf[i] - 0x30); i++; }
    if (buf[i] !== 0x3a) return -1; i++;
    if (buf[i] !== 0x22) return -1; i++;
    i += len;
    if (buf[i] !== 0x22) return -1; i++;
    return i;
  }
  return -1;
}

// ────────────────────────────────────────────────────────────────────────────────
// Step 3 — Per-anime fetch + shape
// ────────────────────────────────────────────────────────────────────────────────

const stripHtml = (s) => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

function resolveGenres(rawGenres, genreMap) {
  if (!Array.isArray(rawGenres) || rawGenres.length === 0) return [];
  const ids = [];
  for (const entry of rawGenres) {
    if (typeof entry === 'string' && entry.startsWith('a:')) ids.push(...parsePhpSerializedArray(entry));
    else if (typeof entry === 'string' && entry.length > 0)  ids.push(entry);
  }
  return ids.map(id => genreMap.get(String(id))?.name || `#${id}`);
}

async function fetchEpisodeDetail(id) {
  const res = await fetchJson(`${EPISODE_DETAIL_BASE}/${id}`, {
    delayMs: EPISODE_DETAIL_DELAY_MS,
  });
  if (!res.ok || !res.data) return null;
  const ep = res.data;
  // Some episodes ship multiple quality tiers under separate keys (dhd/dsd/dfhd/dld)
  const allServers = []
    .concat(ep.meta?.servers || [])
    .concat(ep.meta?.dhd     || [])
    .concat(ep.meta?.dsd     || [])
    .concat(ep.meta?.dfhd    || [])
    .concat(ep.meta?.dld     || []);
  return {
    id:         ep.id,
    number:     ep.meta?.episode_number ?? null,
    title:      ep.title?.rendered || ep.title || '',
    servers:    allServers,
    screenshot: ep.meta?.screenshot || ep.meta?.episode_screenshot || '',
    views:      parseInt(ep.meta?.post_views_count || '0', 10) || 0,
    video_type: ep.meta?.video_type || '',
    date:       ep.date || ep.modified || ep.modified_gmt || null,
    modified:   ep.modified || ep.modified_gmt || null,
  };
}

async function fetchEpisodes(slug) {
  const res = await fetchJson(`${CUSTOM_BASE}/anime-episodes/green/blue/ldu/${slug}`);
  if (!res.ok || !Array.isArray(res.data)) return [];

  // Two response shapes seen in practice:
  //   1. Array of numeric post IDs:    [17687, 17688, 17689, ...]
  //   2. Array of full episode objects (older endpoint behaviour)
  const ids = res.data.map(x => (typeof x === 'number' ? x : x?.id)).filter(Boolean);

  // Stub mode: just record IDs, skip the per-episode fetches (much faster but
  // leaves servers empty — useful for catalog-only refreshes).
  if (SKIP_EPISODE_DETAILS) {
    return ids.map(id => ({ id, number: null, title: '', servers: [], screenshot: '', views: 0 }));
  }

  // One HTTP request per episode ID so each row gets its own servers[] + screenshot.
  const out = [];
  for (const id of ids) {
    const detail = await fetchEpisodeDetail(id);
    out.push(detail || { id, number: null, title: '', servers: [], screenshot: '', views: 0 });
  }
  // Sort by numeric episode_number when available (some shows ship out of order)
  out.sort((a, b) => (parseInt(a.number) || 0) - (parseInt(b.number) || 0));
  return out;
}

// Fetch and parse the public HTML page for fields the API doesn't expose:
//   - genre names                  (the meta only has IDs; no REST taxonomy)
//   - broadcast day                (Arabic day label as a fallback for dayshow)
// Returns { genres: string[], broadcastDay: string|null } — both possibly empty.
async function scrapeAnimeHtml(link) {
  if (!link) return { genres: [], broadcastDay: null };
  await sleep(BATCH_FETCH_DELAY_MS);
  let html;
  try {
    const res = await fetchWithRetry(link);
    if (!res.ok) return { genres: [], broadcastDay: null };
    html = await res.text();
  } catch {
    return { genres: [], broadcastDay: null };
  }

  // <ul class="anime-genres"><li><a href="…">NAME</a></li>…</ul>
  const genres = [];
  const genreBlock = html.match(/<ul class="anime-genres">([\s\S]*?)<\/ul>/);
  if (genreBlock) {
    const linkRe = /<a [^>]*>([^<]+)<\/a>/g;
    let m;
    while ((m = linkRe.exec(genreBlock[1]))) genres.push(m[1].trim());
  }

  // <li><span>يوم العرض:</span> ARABIC_DAY</li>
  let broadcastDay = null;
  const dayMatch = html.match(/<li><span>يوم العرض:<\/span>\s*([^<]+)<\/li>/);
  if (dayMatch) broadcastDay = dayMatch[1].trim();

  return { genres, broadcastDay };
}

async function fetchAnimeDetails(slug) {
  const res = await fetchJson(`${CUSTOM_BASE}/anime-details/${slug}`);
  return res.ok ? res.data : null;
}

/** Site search — used as fallback when /wp/v2/anime?slug= returns nothing. */
async function fetchSearchAnime(query) {
  const q = String(query || '').trim();
  if (!q) return [];
  const res = await fetchJson(`${CUSTOM_BASE}/search-anime?search=${encodeURIComponent(q)}`);
  if (!res.ok) return [];
  const d = res.data;
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.data)) return d.data;
  if (Array.isArray(d?.results)) return d.results;
  if (Array.isArray(d?.posts)) return d.posts;
  return [];
}

/** Resolve a WordPress /anime post for --slug= when the slug endpoint misses. */
async function resolveWpAnimeItem(slug) {
  const lookup = await fetchJson(`${WP_BASE}/anime?slug=${encodeURIComponent(slug)}`);
  if (lookup.ok && Array.isArray(lookup.data) && lookup.data.length > 0) {
    return lookup.data[0];
  }
  const hits = await fetchSearchAnime(slug);
  for (const h of hits) {
    const s = h.slug || h?.slug;
    if (s && String(s).toLowerCase() === String(slug).toLowerCase()) {
      return {
        id:    h.id ?? h.ID,
        slug:  h.slug,
        title: h.title || { rendered: h.name || h.title_en || '' },
        link:  h.link || h.url || '',
        content: h.content,
        yoast_head_json: h.yoast_head_json,
        modified: h.modified,
        modified_gmt: h.modified_gmt,
      };
    }
  }
  return null;
}

function shapeAnime({ wpItem, customDetails, episodes, genreMap, scraped }) {
  const meta = customDetails?.term_meta || {};

  // Track every meta key we observed so the summary can flag schema gaps
  for (const k of Object.keys(meta)) STATS.metaKeysSeen.add(k);

  // Try to recover an Arabic title from yoast SEO fields
  let titleAr = customDetails?.title_ar || '';
  const yoast = wpItem.yoast_head_json?.title || wpItem.yoast_head;
  if (!titleAr && typeof yoast === 'string') {
    const m = yoast.match(/<title>(.*?)<\/title>/) || [null, yoast];
    if (m && m[1]) {
      titleAr = m[1]
        .replace(/جميع حلقات انمي\s+/, '')
        .replace(/انمي\s+/, '')
        .replace(/فيلم\s+/, '')
        .replace(/\s+مترجم.*/, '')
        .replace(/\s+-\s+WitAnime/, '')
        .trim();
    }
  }

  const titleEn = customDetails?.title_en
                || wpItem.title?.rendered
                || customDetails?.name
                || '';

  // Broadcast day: prefer the meta field, fall back to HTML scrape (Arabic),
  // then map Arabic → English so the schedule page can match by `dayshow.id`.
  let broadcast = null;
  if (Array.isArray(meta.dayshow) && meta.dayshow.length > 0) {
    broadcast = meta.dayshow[0];
  } else if (scraped?.broadcastDay) {
    broadcast = ARABIC_DAYS_MAP[scraped.broadcastDay] || scraped.broadcastDay;
  }

  // Genres: HTML scrape (real Arabic names) wins over the term_meta IDs since
  // the upstream taxonomy is not REST-exposed.
  const scrapedGenres = Array.isArray(scraped?.genres) ? scraped.genres : [];
  const genres = scrapedGenres.length > 0
               ? scrapedGenres
               : resolveGenres(meta.anime_genres, genreMap);

  const shaped = {
    id:            wpItem.id,
    slug:          wpItem.slug,
    name:          stripHtml(titleEn),
    name_en:       stripHtml(titleEn),
    name_ar:       stripHtml(titleAr),
    description:   customDetails?.description
                || stripHtml(wpItem.content?.rendered || wpItem.description || ''),
    image:         meta.poster?.[0]      || meta.anime_poster?.[0] || '',
    cover:         meta.cover?.[0]       || meta.background?.[0]   || meta.anime_cover?.[0] || '',
    status:        STATUS_MAP[meta.anime_status?.[0]] || meta.anime_status?.[0] || 'Unknown',
    type:          TYPE_MAP[meta.anime_type?.[0]]     || meta.anime_type?.[0]   || 'TV',
    year:          meta.anime_release_year?.[0] || '',
    season:        meta.anime_season?.[0]       || '',
    rating:        parseFloat(meta.anime_rating?.[0] || meta.rating?.[0] || '0') || 0,
    views_count:   parseInt(String(meta.term_views_count?.[0] || '0').replace(/,/g, ''), 10) || 0,
    genres,
    episode_count: episodes.length || parseInt(customDetails?.episode_count || '0', 10) || 0,
    episodes,
    broadcast_day: broadcast,
    duration:      meta.anime_duration?.[0] || '',
    source:        meta.anime_source?.[0]   || '',
    // Pre-bucketed alphabet keys from the upstream — used by the A-Z anime list
    // page, replaces the brittle locale-aware regex normalisation.
    alphabet_en:   meta.anime_en_alphabet?.[0] || '',
    alphabet_ar:   meta.anime_ar_alphabet?.[0] || '',
    mal_page:      meta.mal_page?.[0] || '',
    trailer:       meta.anime_trailer?.[0] || '',
    raw: {
      wp_link:     wpItem.link || '',
      wp_modified: wpItem.modified || wpItem.modified_gmt || null,
    },
    enriched:   customDetails !== null,
    fetched_at: new Date().toISOString(),
  };

  // Catalogue any meta keys we observed but did not surface in the shape
  const knownKeys = new Set([
    'poster', 'anime_poster', 'cover', 'background', 'anime_cover',
    'anime_status', 'anime_type', 'anime_release_year', 'anime_season',
    'anime_rating', 'rating', 'term_views_count', 'anime_genres',
    'dayshow', 'anime_duration', 'mal_page', 'anime_trailer',
    'anime_source', 'anime_en_alphabet', 'anime_ar_alphabet',
  ]);
  for (const k of Object.keys(meta)) if (!knownKeys.has(k)) STATS.schemaSurprises.add(k);

  return shaped;
}

async function enrichOne(wpItem, genreMap) {
  // Run details + episodes + HTML scrape in parallel; each is rate-limited
  // independently inside fetchJson / scrapeAnimeHtml.
  const [details, episodes, scraped] = await Promise.all([
    fetchAnimeDetails(wpItem.slug),
    fetchEpisodes(wpItem.slug),
    scrapeAnimeHtml(wpItem.link),
  ]);
  if (!details) STATS.baseOnly++;
  else          STATS.fullyEnriched++;
  return shapeAnime({ wpItem, customDetails: details, episodes, genreMap, scraped });
}

// ────────────────────────────────────────────────────────────────────────────────
// Catalog pagination
// ────────────────────────────────────────────────────────────────────────────────

/**
 * @param {number | null} maxItems  If set, stop pagination once this many posts are loaded (first N in API order).
 */
async function fetchAllPages(maxItems = null) {
  console.log('\n═══════════════════════════════════════════════════════════════');
  console.log('STEP 2 · Paginated catalog fetch');
  if (maxItems != null) console.log(`  (--limit=${maxItems}: will stop after ${maxItems} items)`);
  console.log('═══════════════════════════════════════════════════════════════\n');

  const all = [];
  let page = 1;
  let totalPages = null;
  while (true) {
    const url = `${WP_BASE}/anime?per_page=100&page=${page}`;
    const res = await fetchJson(url);
    if (!res.ok) {
      console.warn(`  ✗ page ${page} failed (status ${res.status || res.error}) — stopping.`);
      break;
    }
    if (!Array.isArray(res.data) || res.data.length === 0) break;
    all.push(...res.data);
    if (maxItems != null && all.length >= maxItems) {
      const trimmed = all.slice(0, maxItems);
      console.log(`  page ${page}: trimmed to --limit=${maxItems} (cumulative: ${trimmed.length})`);
      console.log(`\n  ✓ ${trimmed.length} animes loaded from /wp/v2/anime (limit applied)\n`);
      return trimmed;
    }
    if (totalPages == null) {
      const tp = res.headers?.get?.('X-WP-TotalPages');
      totalPages = tp ? parseInt(tp, 10) : null;
    }
    console.log(`  page ${page}${totalPages ? '/' + totalPages : ''}: +${res.data.length} (cumulative: ${all.length})`);
    if (res.data.length < 100) break;
    page++;
    if (DRY_RUN && page > 2) {
      console.log('  (dry-run: stopping after 2 pages)');
      break;
    }
  }
  const out = maxItems != null ? all.slice(0, maxItems) : all;
  console.log(`\n  ✓ ${out.length} animes loaded from /wp/v2/anime\n`);
  return out;
}

// ────────────────────────────────────────────────────────────────────────────────
// Existing catalog (smart cache + incremental merge)
// ────────────────────────────────────────────────────────────────────────────────

function episodesFullyHaveServers(anime) {
  if (SKIP_EPISODE_DETAILS) return false;
  const eps = anime?.episodes;
  if (!Array.isArray(eps) || eps.length === 0) return false;
  return eps.every((ep) => Array.isArray(ep.servers) && ep.servers.length > 0);
}

async function loadExistingCatalogMap() {
  try {
    const raw = await fs.readFile(ANIMES_PATH, 'utf8');
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return new Map();
    const m = new Map();
    for (const row of data) {
      if (row?.slug) m.set(row.slug, row);
    }
    return m;
  } catch {
    return new Map();
  }
}

/** Full catalog sorted for JSON write (merge of map values). */
function catalogToSortedArray(catalogBySlug) {
  const out = [...catalogBySlug.values()];
  out.sort((a, b) => (a.name_en || '').localeCompare(b.name_en || ''));
  return out;
}

async function writeAnimesJsonOnly(results) {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  await fs.writeFile(ANIMES_PATH, JSON.stringify(results, null, 2), 'utf8');
}

async function enrichOneSafe(wpItem, genreMap) {
  try {
    return await enrichOne(wpItem, genreMap);
  } catch (err) {
    console.warn(`\n  ⚠ enrichment crashed for ${wpItem.slug}: ${err.message}`);
    STATS.baseOnly++;
    return shapeAnime({
      wpItem,
      customDetails: null,
      episodes:      [],
      genreMap,
      scraped:       null,
    });
  }
}

async function main() {
  console.log(`Configured: BATCH_FETCH_DELAY_MS=${BATCH_FETCH_DELAY_MS}, ` +
              `EPISODE_DETAIL_DELAY_MS=${EPISODE_DETAIL_DELAY_MS}, BATCH_DELAY_MS=${BATCH_DELAY_MS}, ` +
              `ANIME_CONCURRENCY=${ANIME_CONCURRENCY}, SAVE_EVERY_N=${SAVE_EVERY_N}, ` +
              `FETCH_LIMIT=${FETCH_LIMIT ?? '(none)'}, ` +
              `DRY_RUN=${DRY_RUN}, SLUG=${SINGLE_SLUG || '(none)'}, VERBOSE=${VERBOSE}\n`);

  await discoverRoutes();
  const genreMap = await buildTaxonomyMap('anime_genres');

  // Best-effort: try a couple of taxonomies that *might* exist. Failures are
  // silent — they only contribute to "routes failed" in the meta dump.
  await buildTaxonomyMap('anime_status').catch(() => {});
  await buildTaxonomyMap('anime_type').catch(() => {});

  if (SINGLE_SLUG) {
    console.log(`\n═══════════════════════════════════════════════════════════════`);
    console.log(`STEP 3 · Single-slug debug for "${SINGLE_SLUG}"`);
    console.log(`═══════════════════════════════════════════════════════════════\n`);
    const wpItem = await resolveWpAnimeItem(SINGLE_SLUG);
    if (!wpItem || !wpItem.slug) {
      console.error(`✗ Slug "${SINGLE_SLUG}" not found (wp/v2/anime or search-anime).`);
      await persistMeta([]);
      process.exit(1);
    }
    const shaped = await enrichOne(wpItem, genreMap);
    console.log('\n--- SHAPED OBJECT ---');
    console.dir(shaped, { depth: null, colors: true });
    console.log('\n--- ALL term_meta KEYS SEEN ---');
    console.log([...STATS.metaKeysSeen].sort());
    await persistMeta([shaped]);
    return;
  }

  const items = await fetchAllPages(FETCH_LIMIT);
  STATS.totalAnimes = items.length;

  console.log('═══════════════════════════════════════════════════════════════');
  console.log('STEP 3 · Enriching');
  console.log('═══════════════════════════════════════════════════════════════\n');

  const limit = DRY_RUN ? Math.min(5, items.length) : items.length;
  const catalogBySlug = await loadExistingCatalogMap();
  const workIndices = [];

  for (let i = 0; i < limit; i++) {
    const item = items[i];
    const cached = catalogBySlug.get(item.slug);
    if (episodesFullyHaveServers(cached)) {
      STATS.cacheSkipped++;
    } else {
      workIndices.push(i);
    }
  }

  console.log(`  Catalog merge: ${catalogBySlug.size} row(s) loaded from disk; ` +
              `this run enriches ${limit} slug(s) from the API slice.`);
  console.log(`  Smart-cache: ${STATS.cacheSkipped} animes skipped (episodes already had servers).`);
  console.log(`  Work queue: ${workIndices.length} to enrich · concurrency=${ANIME_CONCURRENCY} · ` +
              `${BATCH_DELAY_MS}ms between batches · ${EPISODE_DETAIL_DELAY_MS}ms between episode fetches.\n`);

  let completedSinceLastSave = 0;

  for (let b = 0; b < workIndices.length; b += ANIME_CONCURRENCY) {
    const slice = workIndices.slice(b, b + ANIME_CONCURRENCY);
    const batch = await Promise.all(
      slice.map(async (i) => {
        const item = items[i];
        process.stdout.write(`  Enriching ${i + 1}/${limit} (${item.slug})...`.padEnd(80) + '\r');
        const shaped = await enrichOneSafe(item, genreMap);
        return { i, shaped };
      }),
    );

    for (const { i, shaped } of batch) {
      catalogBySlug.set(items[i].slug, shaped);
      completedSinceLastSave++;
    }

    while (completedSinceLastSave >= SAVE_EVERY_N) {
      await writeAnimesJsonOnly(catalogToSortedArray(catalogBySlug));
      completedSinceLastSave -= SAVE_EVERY_N;
      console.log(`\n  💾 Checkpoint: wrote ${ANIMES_PATH} (every ${SAVE_EVERY_N} enrichments)\n`);
    }

    if (b + ANIME_CONCURRENCY < workIndices.length) {
      await sleep(BATCH_DELAY_MS);
    }
  }

  console.log('\n');

  const finalMerged = catalogToSortedArray(catalogBySlug);
  await writeOutputs(finalMerged);
  await printSummary(finalMerged);
}

// ────────────────────────────────────────────────────────────────────────────────
// Output
// ────────────────────────────────────────────────────────────────────────────────

async function writeOutputs(results) {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  results.sort((a, b) => (a.name_en || '').localeCompare(b.name_en || ''));
  await fs.writeFile(ANIMES_PATH, JSON.stringify(results, null, 2), 'utf8');
  await persistMeta(results);
}

async function persistMeta(results) {
  if (!WRITE_META) return;
  const meta = {
    total:            results.length,
    fetched_at:       new Date().toISOString(),
    api_base:         API_ROOT,
    fetch_delay_ms:        BATCH_FETCH_DELAY_MS,
    episode_detail_delay_ms: EPISODE_DETAIL_DELAY_MS,
    batch_delay_ms:        BATCH_DELAY_MS,
    anime_concurrency:     ANIME_CONCURRENCY,
    save_every_n:          SAVE_EVERY_N,
    cache_skipped:         STATS.cacheSkipped,
    dry_run:          DRY_RUN,
    fetch_limit:      FETCH_LIMIT,
    elapsed_seconds:  Math.round((Date.now() - STATS.startedAt) / 100) / 10,
    routes_discovered: STATS.routesDiscovered,
    routes_used:       [...STATS.routesUsed].sort(),
    routes_failed:     [...STATS.routesFailed.entries()].map(([url, info]) => ({ url, ...info })),
    fully_enriched:    STATS.fullyEnriched,
    base_only:         STATS.baseOnly,
    meta_keys_seen:    [...STATS.metaKeysSeen].sort(),
    taxonomies_found:  Object.fromEntries(STATS.taxonomiesFound),
    schema_surprises:  [...STATS.schemaSurprises].sort(),
  };
  await fs.writeFile(META_PATH, JSON.stringify(meta, null, 2), 'utf8');
}

async function printSummary(results) {
  const fileSize = (await fs.stat(ANIMES_PATH)).size;
  const sizeMb   = (fileSize / 1024 / 1024).toFixed(2);
  const elapsed  = ((Date.now() - STATS.startedAt) / 1000).toFixed(1);

  // Routes that exist on the server but were never hit by this run
  const usedStems = new Set([...STATS.routesUsed].map(stripQuery));
  const unused = STATS.routesDiscovered.filter(({ route }) => {
    // Convert WP route patterns like "/wp/v2/posts/(?P<id>[\d]+)" to a stem we can match.
    const stem = route
      .replace(/\(\?P<[^>]+>[^)]+\)/g, '')   // strip named regex groups
      .replace(/\/+/g, '/')
      .replace(/\/$/, '');
    for (const u of usedStems) {
      const tail = u.replace(API_ROOT, '/');
      if (tail.startsWith(stem) || stem.startsWith(tail)) return false;
    }
    return true;
  }).map(r => r.route);

  console.log('═══════════════════════════════════════════════════════════════');
  console.log('SUMMARY');
  console.log('═══════════════════════════════════════════════════════════════');
  console.log(`  Mode:                ${DRY_RUN ? 'DRY-RUN' : 'FULL'}`);
  console.log(`  Total animes saved:  ${results.length}`);
  console.log(`  Cache skipped:       ${STATS.cacheSkipped}`);
  console.log(`  Fully enriched:      ${STATS.fullyEnriched}`);
  console.log(`  Base only:           ${STATS.baseOnly}`);
  console.log(`  Routes discovered:   ${STATS.routesDiscovered.length}`);
  console.log(`  Routes used:         ${STATS.routesUsed.size}`);
  console.log(`  Routes never hit:    ${unused.length}`);
  console.log(`  Failed requests:     ${STATS.routesFailed.size}`);
  console.log(`  Output file:         ${ANIMES_PATH}`);
  console.log(`  File size:           ${sizeMb} MB`);
  console.log(`  Elapsed:             ${elapsed}s\n`);

  if (STATS.metaKeysSeen.size) {
    console.log('  ALL term_meta keys observed:');
    console.log('    ' + [...STATS.metaKeysSeen].sort().join(', '));
    console.log('');
  }

  if (STATS.schemaSurprises.size) {
    console.log('  Meta keys present upstream but NOT in the shaped object:');
    [...STATS.schemaSurprises].sort().forEach(k => console.log(`    - ${k}`));
    console.log('');
  }

  if (STATS.routesFailed.size) {
    console.log('  Failed requests:');
    for (const [url, info] of STATS.routesFailed) {
      console.log(`    ${url}  →  ${info.lastError} (after ${info.attempts} attempts)`);
    }
    console.log('');
  }

  if (unused.length && unused.length < 60) {
    console.log('  Routes discovered but NOT exercised by this run:');
    unused.forEach(r => console.log(`    - ${r}`));
    console.log('');
  } else if (unused.length) {
    console.log(`  ${unused.length} routes discovered but not exercised (re-run with --write-meta to dump the full list).\n`);
  }
}

main().catch(err => {
  console.error('\n💥 Fatal:', err);
  process.exit(1);
});
