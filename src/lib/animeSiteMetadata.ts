import type { Metadata } from "next";
import type { Anime } from "@/lib/api";

const SITE_NAME = "RobinAnime";

function siteOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw) {
    try {
      return new URL(raw).origin;
    } catch {
      /* fall through */
    }
  }
  return "https://robinanime.fun";
}

export function stripHtmlForMeta(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export function animeDisplayTitle(anime: Pick<Anime, "name_en" | "name" | "name_ar">): string {
  return anime.name_en?.trim() || anime.name?.trim() || anime.name_ar?.trim() || "Anime";
}

export function animeOgImage(anime: Pick<Anime, "cover" | "image">): string {
  const u = (anime.cover || anime.image || "").trim();
  if (!u) return "";
  if (u.startsWith("http://") || u.startsWith("https://")) return u;
  return `${siteOrigin()}${u.startsWith("/") ? u : `/${u}`}`;
}

function metaDescription(displayTitle: string, animeDescription: string): string {
  const stripped = stripHtmlForMeta(animeDescription);
  const excerpt = stripped.slice(0, 150).trim();
  const lead = `مشاهدة وتحميل أنمي ${displayTitle} مترجم كامل باحترافية على ${SITE_NAME}.`;
  if (excerpt) {
    return `${lead} ${excerpt}`;
  }
  return `${lead} شاهد أحدث الحلقات بجودة عالية وسيرفرات سريعة.`;
}

function seoTitle(displayTitle: string): string {
  return `${displayTitle} مترجم - مشاهدة وتحميل | ${SITE_NAME}`;
}

export function buildAnimeDetailsMetadata(anime: Anime, path: string): Metadata {
  const displayTitle = animeDisplayTitle(anime);
  const title = seoTitle(displayTitle);
  const description = metaDescription(displayTitle, anime.description || "");
  const image = animeOgImage(anime);
  const url = `${siteOrigin()}${path}`;

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      locale: "ar_SA",
      type: "website",
      images: image
        ? [{ url: image, width: 1200, height: 630, alt: displayTitle }]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export function buildWatchPageMetadata(
  anime: Anime,
  episodeLabel: string,
  path: string,
  search: string,
): Metadata {
  const displayTitle = animeDisplayTitle(anime);
  const title = `${displayTitle} — الحلقة ${episodeLabel} مترجم - مشاهدة وتحميل | ${SITE_NAME}`;
  const stripped = stripHtmlForMeta(anime.description || "");
  const excerpt = stripped.slice(0, 150).trim();
  const description = excerpt
    ? `مشاهدة وتحميل أنمي ${displayTitle} الحلقة ${episodeLabel} مترجم كامل باحترافية على ${SITE_NAME}. ${excerpt}`
    : `مشاهدة وتحميل أنمي ${displayTitle} الحلقة ${episodeLabel} مترجم كامل باحترافية على ${SITE_NAME}. شاهد أحدث الحلقات بجودة عالية وسيرفرات سريعة.`;
  const image = animeOgImage(anime);
  const url = `${siteOrigin()}${path}${search}`;

  return {
    title,
    description,
    alternates: { canonical: `${path}${search}` },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      locale: "ar_SA",
      type: "website",
      images: image
        ? [{ url: image, width: 1200, height: 630, alt: `${displayTitle} — ${episodeLabel}` }]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}
