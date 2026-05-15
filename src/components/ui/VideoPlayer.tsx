"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";

interface VideoPlayerProps {
  /** Canonical embed URL (also used for "open in new tab" links outside this file). */
  url: string;
}

/** Hosts that MUST go through the proxy (e.g. 403 without spoofed headers). */
const PROXY_HOSTS = ["yonaplay"];

function toEmbedUrl(raw: string): string {
  try {
    const u = new URL(raw);
    const host = u.hostname.toLowerCase();

    if (/mp4upload\.com$/i.test(host)) {
      const path = u.pathname.replace(/\/+$/, "");
      if (/^\/embed-/i.test(path)) return raw;
      const id = path.replace(/^\/+/, "");
      if (!id) return raw;
      return `${u.origin}/embed-${id}.html`;
    }

    if (/videa\.hu$/i.test(host)) {
      const embedMatch = u.pathname.match(/\/player\b/i);
      if (embedMatch && u.searchParams.get("v")) return raw;

      const idMatch =
        u.pathname.match(/\/(?:player\?v=|videok\/[^/]+-)([a-zA-Z0-9]+)/) ??
        u.pathname.match(/\/([a-zA-Z0-9]+)\/?$/);
      const id = idMatch?.[1] ?? u.searchParams.get("v");
      if (id) return `https://videa.hu/player?v=${id}`;
      return raw;
    }

    return raw;
  } catch {
    return raw;
  }
}

function shouldLoadDirect(embedUrl: string): boolean {
  try {
    const host = new URL(embedUrl).hostname.toLowerCase();
    if (PROXY_HOSTS.some((h) => host.includes(h))) return false;
    return true;
  } catch {
    return false;
  }
}

export default function VideoPlayer({ url }: VideoPlayerProps) {
  const [isLoading, setIsLoading] = useState(true);

  const activeUrl = (url ?? "").trim();

  const iframeSrc = useMemo(() => {
    if (!activeUrl) return "";
    try {
      const parsed = new URL(activeUrl);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return activeUrl;
    } catch {
      return activeUrl;
    }

    const embedUrl = toEmbedUrl(activeUrl);

    if (shouldLoadDirect(embedUrl)) return embedUrl;

    return `/api/proxy-stream?url=${encodeURIComponent(embedUrl)}`;
  }, [activeUrl]);

  useEffect(() => {
    setIsLoading(true);
  }, [url]);

  return (
    <div className="video-player-root relative isolate w-full aspect-video rounded-2xl border border-zinc-800 bg-black shadow-2xl">
      {isLoading && activeUrl ? (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-2xl bg-black">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="text-sm font-medium text-zinc-400">جاري تحميل المشغّل…</span>
        </div>
      ) : null}

      {activeUrl ? (
        <iframe
          key={iframeSrc}
          src={iframeSrc}
          title="مشغّل الفيديو"
          className="absolute inset-0 z-0 h-full w-full rounded-2xl border-none bg-black"
          style={{ background: "#000" }}
          allow="autoplay; fullscreen *; encrypted-media; picture-in-picture"
          allowFullScreen
          // Legacy embed hosts (Streamwish, etc.) — lowercase DOM attrs per React
          {...({ webkitallowfullscreen: "", mozallowfullscreen: "" } as Record<string, string>)}
          referrerPolicy="no-referrer"
          onLoad={() => setIsLoading(false)}
        />
      ) : (
        <div className="flex min-h-[200px] w-full items-center justify-center rounded-2xl text-sm font-bold text-zinc-500">
          لا يوجد رابط بث
        </div>
      )}
    </div>
  );
}
