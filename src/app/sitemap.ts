import type { MetadataRoute } from "next";
import { getAllAnimes } from "@/lib/api";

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

/** Absolute canonical URL — no trailing slash on origin, path begins with /. */
function abs(path: string): string {
  const origin = siteOrigin().replace(/\/+$/, "");
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${origin}${p}`;
}

function lastModFromAnime(fetched_at?: string): Date | undefined {
  if (!fetched_at) return undefined;
  const d = new Date(fetched_at);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const routes: MetadataRoute.Sitemap = [
    {
      url: abs("/"),
      priority: 1,
      changeFrequency: "daily",
    },
    {
      url: abs("/anime-movies"),
      priority: 0.8,
      changeFrequency: "daily",
    },
    {
      url: abs("/anime-list"),
      priority: 0.8,
      changeFrequency: "daily",
    },
    {
      url: abs("/season"),
      priority: 0.9,
      changeFrequency: "daily",
    },
  ];

  const seen = new Set<string>();

  for (const anime of getAllAnimes()) {
    const slug = String(anime.slug ?? "").trim();
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);

    routes.push({
      url: abs(`/anime/${slug}`),
      lastModified: lastModFromAnime(anime.fetched_at),
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  return routes;
}
