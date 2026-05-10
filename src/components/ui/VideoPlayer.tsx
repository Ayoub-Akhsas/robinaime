"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";

interface VideoPlayerProps {
  /** Canonical embed URL (also used for “open in new tab” links outside this file). */
  url: string;
}

export default function VideoPlayer({ url }: VideoPlayerProps) {
  const [isLoading, setIsLoading] = useState(true);

  const iframeSrc = useMemo(() => {
    if (!url?.trim()) return "";
    return `/api/proxy-stream?url=${encodeURIComponent(url)}`;
  }, [url]);

  useEffect(() => {
    setIsLoading(true);
  }, [url]);

  return (
    <div className="relative w-full aspect-video overflow-hidden rounded-2xl border border-zinc-800 bg-black shadow-2xl">
      {isLoading && iframeSrc ? (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-zinc-900">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="text-sm font-medium text-zinc-400">جاري تحميل المشغّل…</span>
        </div>
      ) : null}
      {iframeSrc ? (
        <iframe
          key={iframeSrc}
          src={iframeSrc}
          title="مشغّل الفيديو"
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="no-referrer"
          className="absolute inset-0 z-0 h-full w-full border-none"
          onLoad={() => setIsLoading(false)}
        />
      ) : (
        <div className="flex h-full min-h-[200px] items-center justify-center text-sm font-bold text-zinc-500">
          لا يوجد رابط بث
        </div>
      )}
    </div>
  );
}
