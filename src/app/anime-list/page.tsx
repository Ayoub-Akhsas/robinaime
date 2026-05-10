import { getAllAnimes, type Anime } from "@/lib/api";
import AnimeListClient from "./AnimeListClient";

export const dynamic = "force-static";

export default async function AnimeListPage({
  searchParams,
}: {
  searchParams: Promise<{ letter?: string; page?: string }>;
}) {
  const resolvedParams = await searchParams;
  const selectedLetter = resolvedParams.letter || "A";
  const currentPage = Math.max(1, parseInt(resolvedParams.page || "1", 10));
  const ITEMS_PER_PAGE = 24;

  const allAnimes = getAllAnimes();

  const englishAlphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  const arabicAlphabet = [
    "أ", "ب", "ت", "ث", "ج", "ح", "خ", "د", "ذ", "ر", "ز", "س", "ش", "ص", "ض", "ط", "ظ", "ع", "غ", "ف", "ق", "ك", "ل", "م", "ن", "هـ", "و", "ي",
  ];
  const navigationLetters = [...englishAlphabet, ...arabicAlphabet];

  const isArabic = (char: string) => /[\u0600-\u06FF]/.test(char);

  const normalize = (text: string) =>
    (text || "").trim().replace(/^ال/, "").replace(/^[أإآ]/, "ا");

  function matchesLetter(anime: Anime, letter: string) {
    if (isArabic(letter)) {
      if (anime.alphabet_ar) {
        return normalize(anime.alphabet_ar).startsWith(normalize(letter));
      }
      const target = anime.name_ar || anime.name;
      const cleaned = normalize((target || "").replace(/^[^a-zA-Z0-9\u0600-\u06FF]+/, ""));
      return cleaned.startsWith(normalize(letter));
    }
    if (anime.alphabet_en) {
      return anime.alphabet_en.toUpperCase().startsWith(letter.toUpperCase());
    }
    const cleanName = (anime.name_en || anime.name || "")
      .trim()
      .replace(/^[^a-zA-Z0-9\u0600-\u06FF]+/, "");
    return cleanName.toUpperCase().startsWith(letter.toUpperCase());
  }

  const filteredAnimes = allAnimes.filter((a) => matchesLetter(a, selectedLetter));

  const totalPages = Math.ceil(filteredAnimes.length / ITEMS_PER_PAGE);
  const safePage = Math.min(currentPage, Math.max(1, totalPages));
  const paginatedAnimes = filteredAnimes.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE);

  return (
    <AnimeListClient
      paginatedAnimes={paginatedAnimes}
      navigationLetters={navigationLetters}
      selectedLetter={selectedLetter}
      filteredAnimesLength={filteredAnimes.length}
    />
  );
}
