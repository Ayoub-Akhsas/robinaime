import type { Metadata } from "next";
import Navbar from "@/components/layout/Navbar";
import EpisodesList from "@/components/ui/EpisodesList";
import Link from "next/link";
import { Calendar, PlayCircle, Clock, Activity, Monitor, ExternalLink, PlaySquare, Eye, BookOpen } from "lucide-react";
import { notFound } from "next/navigation";
import { getAnimeBySlug, getAllAnimes, getEpisodeDisplayNumber, watchPageUrl } from "@/lib/api";
import { buildAnimeDetailsMetadata } from "@/lib/animeSiteMetadata";

export const dynamic = "force-static";

export function generateStaticParams() {
  return getAllAnimes().map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const anime = getAnimeBySlug(slug);
  if (!anime) {
    return { title: "غير موجود | RobinAnime" };
  }
  return buildAnimeDetailsMetadata(anime, `/anime/${slug}`);
}

export default async function AnimePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const anime = getAnimeBySlug(slug);
  if (!anime) notFound();

  const poster = anime.image || "https://placehold.co/400x600/18181b/3f3f46?text=No+Poster";

  const metaItems = [
    { label: "الموسم", value: anime.year, icon: Calendar },
    { label: "حالة الأنمي", value: anime.status, icon: Activity },
    { label: "النوع", value: anime.type, icon: Monitor },
    { label: "مدة الحلقة", value: anime.duration, icon: Clock },
    { label: "عدد الحلقات", value: anime.episode_count, icon: PlayCircle },
    { label: "المصدر", value: anime.source, icon: BookOpen },
  ].filter((m) => m.value);

  const firstEp = anime.episodes?.[0];
  const firstEpisodeNumber = firstEp ? getEpisodeDisplayNumber(firstEp, 0) : "1";

  return (
    <main className="min-h-screen pb-20 bg-[#09090b] font-cairo" dir="rtl">
      <Navbar />

      <div className="relative pt-24 md:pt-32 pb-16 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-[#09090b]" />
          <div
            className="absolute top-0 left-0 w-full h-full opacity-10"
            style={{
              backgroundImage:
                "radial-gradient(circle at 2px 2px, rgba(255,255,255,0.05) 1px, transparent 0)",
              backgroundSize: "40px 40px",
            }}
          />
        </div>

        <div className="container mx-auto px-4 md:px-8 relative z-10">
          <div className="flex flex-col lg:flex-row gap-12">
            <div className="w-full lg:w-[320px] shrink-0 mx-auto lg:mx-0">
              <div className="relative group aspect-[2/3] rounded-3xl overflow-hidden shadow-2xl shadow-primary/10 border border-white/5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={poster}
                  alt={anime.name_ar || anime.name_en}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              </div>
            </div>

            <div className="flex-1 space-y-8 text-right">
              <div className="space-y-4">
                <div className="flex items-center gap-4 justify-start flex-wrap">
                  <h1 className="text-4xl md:text-5xl font-black text-white leading-tight tracking-tight">
                    {anime.name_ar || anime.name_en}
                  </h1>
                  {anime.views_count > 0 && (
                    <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full border border-white/10">
                      <Eye className="w-4 h-4 text-primary" />
                      <span className="text-xs font-bold text-zinc-400">{anime.views_count.toLocaleString()}</span>
                    </div>
                  )}
                </div>

                {anime.name_en && (
                  <h2 className="text-xl md:text-2xl font-bold text-zinc-500">{anime.name_en}</h2>
                )}

                <div className="flex flex-wrap gap-2 justify-start">
                  {anime.genres && anime.genres.length > 0 ? (
                    anime.genres.map((genre) => (
                      <span
                        key={genre}
                        className="px-4 py-1.5 bg-zinc-900 border border-white/5 rounded-full text-xs font-bold text-zinc-300 hover:border-primary/50 hover:text-primary transition-all cursor-default"
                      >
                        {genre.startsWith("#") ? `#${genre.slice(1)}` : genre}
                      </span>
                    ))
                  ) : (
                    <span className="text-zinc-600 text-xs italic">لا توجد تصنيفات</span>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-lg font-bold text-zinc-400">قصة الأنمي:</h3>
                <p className="text-zinc-300 leading-relaxed text-sm md:text-base max-w-4xl">
                  {anime.description || "لا يوجد وصف متوفر لهذا الأنمي حالياً."}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6 py-8 border-y border-white/5">
                {metaItems.map((item) => (
                  <div key={item.label} className="space-y-2">
                    <div className="flex items-center gap-2 text-zinc-500">
                      <item.icon className="w-4 h-4" />
                      <span className="text-xs font-bold uppercase tracking-wider">{item.label}</span>
                    </div>
                    <p className="text-white font-black text-sm">{item.value || "غير معروف"}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-4 pt-4">
                <Link
                  href={watchPageUrl(slug, firstEpisodeNumber)}
                  className="flex items-center gap-3 px-8 py-4 bg-primary text-white rounded-2xl font-black text-sm hover:bg-primary-400 transition-all shadow-[0_0_25px_rgba(136,8,8,0.5)] hover:scale-105"
                >
                  <PlayCircle className="w-5 h-5 fill-white" />
                  مشاهدة الآن
                </Link>
                {anime.trailer && (
                  <a
                    href={anime.trailer}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 px-8 py-4 bg-transparent border-2 border-primary text-primary rounded-2xl font-black text-sm hover:bg-primary/10 hover:shadow-[0_0_25px_rgba(136,8,8,0.5)] hover:scale-105 transition-all"
                  >
                    <PlaySquare className="w-5 h-5" />
                    عرض التريلر
                  </a>
                )}
                {anime.mal_page && (
                  <a
                    href={anime.mal_page}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 px-8 py-4 bg-zinc-900 text-white rounded-2xl font-black text-sm border border-white/5 hover:bg-zinc-800 transition-all"
                  >
                    <ExternalLink className="w-5 h-5" />
                    صفحة MAL
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-8 mt-12">
        <EpisodesList episodes={anime.episodes} animeSlug={slug} animeCover={poster} />
      </div>
    </main>
  );
}
