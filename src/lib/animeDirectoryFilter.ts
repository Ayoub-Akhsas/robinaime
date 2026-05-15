import type { Anime } from "@/lib/api";

/** Slim row for directory grid + client-side letter filter (no episodes payload). */
export type AnimeDirectoryEntry = Pick<
  Anime,
  | "id"
  | "slug"
  | "name"
  | "name_en"
  | "name_ar"
  | "image"
  | "rating"
  | "type"
  | "status"
  | "episode_count"
  | "alphabet_en"
  | "alphabet_ar"
  | "mal_page"
>;

export const ENGLISH_DIRECTORY_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("") as string[];

/** Same order as the previous server-rendered directory (أ … ي, plus هـ). */
export const ARABIC_DIRECTORY_LETTERS = [
  "أ",
  "ب",
  "ت",
  "ث",
  "ج",
  "ح",
  "خ",
  "د",
  "ذ",
  "ر",
  "ز",
  "س",
  "ش",
  "ص",
  "ض",
  "ط",
  "ظ",
  "ع",
  "غ",
  "ف",
  "ق",
  "ك",
  "ل",
  "م",
  "ن",
  "هـ",
  "و",
  "ي",
] as const;

export const DIRECTORY_NAVIGATION_LETTERS: string[] = [
  ...ENGLISH_DIRECTORY_LETTERS,
  ...ARABIC_DIRECTORY_LETTERS,
];

const AR_LETTER_RE = /[\u0600-\u06FF]/;

export function isArabicScriptLetter(letter: string): boolean {
  return AR_LETTER_RE.test(letter);
}

/** Strip common Arabic article / alef variants for comparison. */
export function normalizeArabicDirectoryKey(text: string): string {
  return (text || "")
    .trim()
    .replace(/^ال+/u, "")
    .replace(/^[أإآٱ]/u, "ا");
}

/** Align UI letter "هـ" with titles that start with ه. */
function normalizeArabicComparison(text: string): string {
  return normalizeArabicDirectoryKey(text).replace(/هـ/g, "ه").replace(/\u0640/g, "");
}

function stripLeadingNonWordChars(s: string): string {
  return (s || "").trim().replace(/^[^\p{L}\p{N}]+/u, "");
}

/**
 * True if this entry belongs under the selected directory letter.
 * English (A–Z): first Latin letter of the display title (name_en, else name).
 * Arabic (أ–ي…): first Arabic letter of name_ar (else name), with article/alef normalization.
 */
export function animeMatchesDirectoryLetter(entry: AnimeDirectoryEntry, letter: string | null): boolean {
  if (letter == null || letter === "") return true;

  if (isArabicScriptLetter(letter)) {
    const rawTitle = (entry.name_ar || entry.name || "").trim();
    const cleaned = normalizeArabicComparison(stripLeadingNonWordChars(rawTitle));
    if (!cleaned) return false;
    const key = normalizeArabicComparison(letter);
    return cleaned.startsWith(key);
  }

  const rawTitle = (entry.name_en || entry.name || "").trim();
  const cleaned = stripLeadingNonWordChars(rawTitle);
  if (!cleaned) return false;
  const m = cleaned.match(/[A-Za-z]/);
  if (!m) return false;
  return m[0]!.toUpperCase() === letter.toUpperCase();
}

export function animeToDirectoryEntry(anime: Anime): AnimeDirectoryEntry {
  return {
    id: anime.id,
    slug: anime.slug,
    name: anime.name,
    name_en: anime.name_en,
    name_ar: anime.name_ar,
    image: anime.image,
    rating: 0,
    type: anime.type,
    status: anime.status,
    episode_count: anime.episode_count,
    alphabet_en: anime.alphabet_en,
    alphabet_ar: anime.alphabet_ar,
    mal_page: anime.mal_page,
  };
}
