import type { Metadata } from "next";
import Navbar from "@/components/layout/Navbar";
import WatchClient from "@/components/WatchClient";
import { notFound } from "next/navigation";
import {
  getAnimeBySlug,
  getEpisodeByNumber,
  getEpisodeDisplayNumber,
  type Episode,
} from "@/lib/api";
import { buildAnimeDetailsMetadata, buildWatchPageMetadata } from "@/lib/animeSiteMetadata";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ep?: string | string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const sp = await searchParams;
  const anime = getAnimeBySlug(slug);
  if (!anime) {
    return { title: "غير موجود | RobinAnime" };
  }

  if (!anime.episodes?.length) {
    return buildAnimeDetailsMetadata(anime, `/anime/${slug}`);
  }

  const epRaw = sp.ep;
  const epFromQuery = Array.isArray(epRaw) ? epRaw[0] : epRaw;
  const defaultEp = getEpisodeDisplayNumber(anime.episodes[0]!, 0);
  const episodeParam = (epFromQuery && String(epFromQuery).trim()) || defaultEp;
  const episode = getEpisodeByNumber(slug, episodeParam);
  if (!episode) {
    return buildAnimeDetailsMetadata(anime, `/anime/${slug}`);
  }

  const search = `?ep=${encodeURIComponent(episodeParam)}`;
  return buildWatchPageMetadata(anime, episodeParam, `/watch/${slug}`, search);
}

function formatEpisodeAddedLabel(iso?: string | null): string | null {
  if (!iso || typeof iso !== "string") return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("ar", { day: "numeric", month: "long", year: "numeric" }).format(d);
}

export default async function WatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ep?: string | string[] }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const epRaw = sp.ep;
  const epFromQuery = Array.isArray(epRaw) ? epRaw[0] : epRaw;

  const anime = getAnimeBySlug(slug);
  if (!anime) notFound();

  if (!anime.episodes?.length) {
    return (
      <main className="min-h-screen pb-20 bg-[#09090b]">
        <Navbar />
        <div className="container mx-auto px-4 md:px-8 mt-32 text-center space-y-4">
          <h1 className="text-2xl font-black text-white">{anime.name_en || anime.name}</h1>
          <p className="text-zinc-500">
            بيانات الحلقات غير متوفرة بعد. يرجى تشغيل scripts/fetch-full-catalog.mjs لتحميل سيرفرات المشاهدة.
          </p>
        </div>
      </main>
    );
  }

  const defaultEp = getEpisodeDisplayNumber(anime.episodes[0]!, 0);
  const episodeParam = (epFromQuery && String(epFromQuery).trim()) || defaultEp;

  const episode = getEpisodeByNumber(slug, episodeParam);
  if (!episode) notFound();

  const epMeta = episode as Episode & { date?: string; modified?: string };
  const episodeAddedLabel = formatEpisodeAddedLabel(epMeta.date || epMeta.modified || null);

  const titleLine = anime.name_en?.trim() || anime.name?.trim() || anime.name_ar?.trim() || "Anime";
  const titleAr = anime.name_ar?.trim() || undefined;

  return (
    <main className="min-h-screen pb-20 bg-[#09090b]">
      <Navbar />
      <div className="container mx-auto px-4 md:px-8 mt-28">
        <WatchClient
          key={`${slug}-${episodeParam}`}
          watchEpisodeParam={episodeParam}
          episode={episode}
          allEpisodes={anime.episodes}
          animeSlug={slug}
          animeTitleLine={titleLine}
          animeTitleAr={titleAr}
          episodeAddedLabel={episodeAddedLabel}
        />
      </div>
    </main>
  );
}
