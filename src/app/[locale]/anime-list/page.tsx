import { Link } from "@/i18n/routing";
import Navbar from "@/components/layout/Navbar";
import { cn } from "@/lib/utils";
import { Star, PlayCircle, Tag } from "lucide-react";
import { useTranslations } from "next-intl";
import { getAllAnimes, type Anime } from "@/lib/api";

export const dynamic = "force-static";

export default async function AnimeListPage({
  searchParams,
}: {
  searchParams: Promise<{ letter?: string; page?: string }>;
}) {
  const resolvedParams = await searchParams;
  const selectedLetter = resolvedParams.letter || "A";
  const currentPage    = Math.max(1, parseInt(resolvedParams.page || "1", 10));
  const ITEMS_PER_PAGE = 24;

  const allAnimes = getAllAnimes();

  const englishAlphabet  = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  const arabicAlphabet   = ["أ","ب","ت","ث","ج","ح","خ","د","ذ","ر","ز","س","ش","ص","ض","ط","ظ","ع","غ","ف","ق","ك","ل","م","ن","هـ","و","ي"];
  const navigationLetters = [...englishAlphabet, ...arabicAlphabet];

  const isArabic = (char: string) => /[\u0600-\u06FF]/.test(char);

  // Heuristic fallback only used for legacy-converted entries that lack the
  // pre-bucketed alphabet fields. Once the catalog has been re-fetched with
  // scripts/fetch-full-catalog.mjs, every anime carries `alphabet_en` and
  // `alphabet_ar` directly — no normalisation needed.
  const normalize = (text: string) => (text || "")
    .trim()
    .replace(/^ال/, "")
    .replace(/^[أإآ]/, "ا");

  function matchesLetter(anime: Anime, letter: string) {
    if (isArabic(letter)) {
      // Prefer the upstream-pre-computed bucket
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
    const cleanName = (anime.name_en || anime.name || "").trim().replace(/^[^a-zA-Z0-9\u0600-\u06FF]+/, "");
    return cleanName.toUpperCase().startsWith(letter.toUpperCase());
  }

  const filteredAnimes = allAnimes.filter((a) => matchesLetter(a, selectedLetter));

  const totalPages = Math.ceil(filteredAnimes.length / ITEMS_PER_PAGE);
  const safePage   = Math.min(currentPage, Math.max(1, totalPages));
  const paginatedAnimes = filteredAnimes.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  return <AnimeListClient
    paginatedAnimes={paginatedAnimes}
    navigationLetters={navigationLetters}
    selectedLetter={selectedLetter}
    filteredAnimesLength={filteredAnimes.length}
  />;
}

function AnimeListClient({
  paginatedAnimes,
  navigationLetters,
  selectedLetter,
  filteredAnimesLength,
}: {
  paginatedAnimes: Anime[];
  navigationLetters: string[];
  selectedLetter: string;
  filteredAnimesLength: number;
}) {
  const t      = useTranslations("AnimeList");
  const common = useTranslations("Common");

  return (
    <main className="min-h-screen pb-20 bg-[#09090b]">
      <Navbar />

      <div className="container mx-auto px-4 md:px-8 mt-28">
        <div className="flex flex-col gap-8">
          <div className="space-y-2 text-start">
            <h1 className="text-3xl md:text-4xl font-black text-white uppercase tracking-tighter">
              {t("title")} <span className="text-primary">{t("titleHighlight")}</span>
            </h1>
            <p className="text-zinc-500 text-sm md:text-base">{t("subtitle")}</p>
          </div>

          <div className="flex flex-wrap gap-2 p-4 bg-zinc-900/50 rounded-2xl border border-white/5 backdrop-blur-sm">
            {navigationLetters.map((letter) => (
              <Link
                key={letter}
                href={`/anime-list?letter=${letter}`}
                className={cn(
                  "w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-xl font-bold transition-all shrink-0",
                  selectedLetter.toUpperCase() === letter.toUpperCase()
                    ? "bg-primary text-white shadow-[0_0_15px_rgba(136,8,8,0.55)] scale-110 z-10"
                    : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white"
                )}
              >
                {letter}
              </Link>
            ))}
          </div>

          {filteredAnimesLength === 0 ? (
            <div className="py-24 text-center">
              <PlayCircle className="w-16 h-16 text-zinc-800 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">{common("noResults")}</h3>
              <p className="text-zinc-500">{t("tryAnotherLetter")}</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
              {paginatedAnimes.map((anime) => (
                <Link
                  key={anime.id}
                  href={`/anime/${anime.slug}`}
                  className="group relative flex flex-col bg-zinc-900 rounded-2xl overflow-hidden border border-white/5 hover:border-primary/50 transition-all duration-500 hover:-translate-y-2 shadow-xl"
                >
                  <div className="relative aspect-[3/4.5] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={anime.image || "https://placehold.co/400x600/18181b/3f3f46?text=No+Image"}
                      alt={anime.name_ar || anime.name_en || anime.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent opacity-60" />

                    <div className="absolute top-3 left-3 px-2 py-1 bg-black/60 backdrop-blur-md rounded-lg border border-white/10 flex items-center gap-1.5 z-10">
                      <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                      <span className="text-[11px] font-black text-white">{anime.rating > 0 ? anime.rating.toFixed(1) : "8.5"}</span>
                    </div>

                    <div className="absolute top-3 right-3 px-2 py-1 bg-primary/90 rounded-lg text-white text-[10px] font-black uppercase tracking-widest z-10">
                      {anime.type || "TV"}
                    </div>
                  </div>

                  <div className="p-4 space-y-2">
                    <h3 className="text-white font-bold text-sm leading-tight line-clamp-2 group-hover:text-primary transition-colors min-h-[2.5rem]">
                      {anime.name_en || anime.name}
                    </h3>
                    <div className="flex items-center justify-between pt-2 border-t border-white/5">
                      <div className="flex items-center gap-1.5 text-zinc-500">
                        <Tag className="w-3 h-3" />
                        <span className="text-[11px] font-medium">{anime.episode_count} {common("episodes")}</span>
                      </div>
                      <span className={cn(
                        "text-[10px] font-bold px-2 py-0.5 rounded",
                        anime.status === "Completed" ? "bg-green-500/10 text-green-500" : "bg-blue-500/10 text-blue-500"
                      )}>
                        {anime.status === "Completed" ? common("completed") : common("ongoing")}
                      </span>
                    </div>
                    {anime.name_ar && (
                      <p className="text-[10px] text-zinc-500 truncate" dir="rtl">
                        {anime.name_ar}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
