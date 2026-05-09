#!/usr/bin/env node
/**
 * scripts/convert-old-to-new.mjs
 *
 * One-shot, network-free conversion of the legacy src/data/animes.json (the
 * format produced by sync-animes.mjs / generate-animes-db.mjs) to the schema
 * produced by fetch-full-catalog.mjs.
 *
 * What survives the conversion:
 *   - id, slug, name, name_en, name_ar, description, image, status,
 *     type (resolved from numeric ID), year, episode_count, duration,
 *     mal_page, trailer, views_count
 *   - genres: PHP-serialized blob → array of term-ID markers ("#344"). Real
 *     names require an HTML scrape (only `fetch-full-catalog.mjs` does that).
 *   - broadcast_day: first English entry from `dayshow[]` if available.
 *
 * What's empty after conversion (must be backfilled by a real fetch):
 *   - cover, season, rating, source, alphabet_en, alphabet_ar
 *   - episodes:  []   ← watch page will say "no servers" until refilled
 *
 * Writes:
 *   src/data/animes.json              (overwritten, new schema)
 *   src/data/animes.legacy-backup.json (backup of the old file, untouched)
 */

import fs   from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

const DATA_DIR    = path.join(__dirname, '..', 'src', 'data');
const SRC_PATH    = path.join(DATA_DIR, 'animes.json');
const BACKUP_PATH = path.join(DATA_DIR, 'animes.legacy-backup.json');

const STATUS_MAP = { '5': 'Completed', '4': 'Ongoing', '3': 'Upcoming' };
const TYPE_MAP   = { '10': 'TV', '13': 'Movie', '14': 'Special', '12': 'OVA', '11': 'ONA' };

// ── PHP serialize parser (byte-aware) ──────────────────────────────────────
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
    if (i === -1 || buf[i] !== 0x3b) break;
    i++;
    if (buf[i] === 0x73) {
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
  if (t === 0x69) { i += 2; while (i < buf.length && buf[i] !== 0x3b) i++; return i; }
  if (t === 0x73) {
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

function resolveGenres(rawGenres) {
  if (!Array.isArray(rawGenres) || rawGenres.length === 0) return [];
  const out = [];
  for (const entry of rawGenres) {
    if (typeof entry === 'string' && entry.startsWith('a:')) out.push(...parsePhpSerializedArray(entry));
    else if (typeof entry === 'string' && entry.length > 0)  out.push(entry);
  }
  // We don't have the ID→name map here — mark with '#' so downstream code can
  // detect "needs real fetch" entries cheaply.
  return out.map(id => `#${id}`);
}

function shape(old) {
  const broadcast = Array.isArray(old.dayshow) && old.dayshow.length > 0
                  ? String(old.dayshow[0])
                  : null;
  const titleEn = old.title_en || old.name || '';
  const titleAr = old.title_ar || '';

  return {
    id:            old.id,
    slug:          old.slug,
    name:          titleEn,
    name_en:       titleEn,
    name_ar:       titleAr,
    description:   old.description || '',
    image:         old.image || '',
    cover:         '',
    status:        STATUS_MAP[old.status] || old.status || 'Unknown',
    type:          TYPE_MAP[old.type] || old.type || 'TV',
    year:          old.release_year || '',
    season:        '',
    rating:        0,
    views_count:   typeof old.views_count === 'number' ? old.views_count
                : parseInt(String(old.views_count || '0').replace(/,/g, ''), 10) || 0,
    genres:        resolveGenres(old.genres),
    episode_count: parseInt(old.episode_count || 0, 10) || 0,
    episodes:      [],
    broadcast_day: broadcast,
    duration:      old.duration || '',
    source:        '',
    alphabet_en:   '',
    alphabet_ar:   '',
    mal_page:      old.mal_page || '',
    trailer:       old.trailer || '',
    raw: {
      converted_from_legacy: true,
      legacy_updated_at:     old.updated_at || null,
    },
    enriched:   false,
    fetched_at: new Date().toISOString(),
  };
}

async function main() {
  console.log('🔄  Converting legacy animes.json → new schema');
  console.log(`    source: ${SRC_PATH}`);
  console.log(`    backup: ${BACKUP_PATH}\n`);

  const raw = await fs.readFile(SRC_PATH, 'utf8');
  const legacy = JSON.parse(raw);
  if (!Array.isArray(legacy)) {
    console.error('✗ Existing animes.json is not an array. Aborting.');
    process.exit(1);
  }
  console.log(`📥 ${legacy.length} legacy entries loaded.`);

  // Detect "already converted" — if every record has `raw.converted_from_legacy`
  // or has `episodes` as an array, the file is in the new schema already.
  const looksConverted = legacy.length > 0
                       && typeof legacy[0]?.raw === 'object'
                       && Array.isArray(legacy[0]?.episodes);
  if (looksConverted) {
    console.warn('⚠ The file already looks like the new schema. Nothing to do.');
    return;
  }

  // Snapshot the legacy file once (don't overwrite an existing backup).
  try { await fs.access(BACKUP_PATH); console.log('📁 Backup already exists, leaving it alone.'); }
  catch { await fs.writeFile(BACKUP_PATH, raw, 'utf8'); console.log('📁 Backup written.'); }

  const converted = [];
  let skipped = 0;
  for (const item of legacy) {
    if (!item || !item.id || !item.slug) { skipped++; continue; }
    converted.push(shape(item));
  }
  converted.sort((a, b) => (a.name_en || '').localeCompare(b.name_en || ''));

  await fs.writeFile(SRC_PATH, JSON.stringify(converted, null, 2), 'utf8');

  const sizeMb = ((await fs.stat(SRC_PATH)).size / 1024 / 1024).toFixed(2);
  console.log('\n══════════════════════════════════════════════');
  console.log(`✓ Converted ${converted.length} entries (skipped ${skipped})`);
  console.log(`✓ New animes.json: ${sizeMb} MB`);
  console.log('\n  Empty fields that need a real fetch to populate:');
  console.log('    episodes[]    — watch page will show "no servers"');
  console.log('    genres        — currently "#344" markers, not Arabic names');
  console.log('    cover, season, rating, source, alphabet_en, alphabet_ar');
  console.log('\n  Run `node scripts/fetch-full-catalog.mjs` (no flags) to backfill.');
}

main().catch(err => { console.error('💥', err); process.exit(1); });
