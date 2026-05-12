"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Play } from "lucide-react";

interface VideoPlayerProps {
  /** Canonical embed URL (also used for “open in new tab” links outside this file). */
  url: string;
}

export default function VideoPlayer({ url }: VideoPlayerProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [isStuck, setIsStuck] = useState(false);
  const [didLoad, setDidLoad] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  const STRICT_HOSTS = useMemo(
    () => ["file-upload", "hlswish", "videa", "hexload", "wahmi", "yonaplay"],
    []
  );

  const activeUrl = (url ?? "").trim();

  const iframeSrc = useMemo(() => {
    if (!activeUrl) return "";
    try {
      const parsed = new URL(activeUrl);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return activeUrl;
    } catch {
      return activeUrl;
    }
    return `/api/proxy-stream?url=${encodeURIComponent(activeUrl)}`;
  }, [activeUrl]);

  const isStrictHost = useMemo(() => {
    if (!activeUrl) return false;
    const lower = activeUrl.toLowerCase();
    return STRICT_HOSTS.some((h) => lower.includes(h));
  }, [activeUrl, STRICT_HOSTS]);

  const openExternal = () => {
    if (!activeUrl) return;
    window.open(activeUrl, "_blank", "noopener,noreferrer");
  };

  useEffect(() => {
    setIsLoading(true);
    setIsStuck(false);
    setDidLoad(false);
  }, [url]);

  useEffect(() => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    if (!activeUrl || isStrictHost || didLoad) return;

    timeoutRef.current = window.setTimeout(() => {
      setIsStuck(true);
    }, 8000);

    return () => {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, [activeUrl, didLoad, isStrictHost]);

  const PremiumFallback = ({ message }: { message: string }) => (
    <div className="absolute inset-0 z-20 flex items-center justify-center p-6">
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-[#111114]/80 shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_20px_60px_rgba(0,0,0,0.7)] backdrop-blur">
        <div className="pointer-events-none absolute -inset-24 bg-[radial-gradient(circle_at_30%_20%,rgba(136,8,8,0.28),transparent_45%),radial-gradient(circle_at_80%_70%,rgba(255,255,255,0.08),transparent_55%)]" />
        <div className="relative flex flex-col items-center gap-4 px-6 py-7 text-center">
          <div className="text-sm font-semibold leading-relaxed text-zinc-200">{message}</div>
          <button
            type="button"
            onClick={openExternal}
            className="inline-flex items-center gap-2 rounded-full bg-[#880808] px-6 py-3 text-sm font-bold text-white shadow-[0_10px_30px_rgba(136,8,8,0.35)] transition hover:bg-[#9a0a0a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#880808]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          >
            <Play className="h-4 w-4 fill-current" />
            تشغيل السيرفر الآن
          </button>
          <div className="text-xs text-zinc-400">سيتم فتحه في نافذة جديدة</div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative w-full aspect-video overflow-hidden rounded-2xl border border-zinc-800 bg-black shadow-2xl">
      {isStrictHost && activeUrl ? (
        <PremiumFallback message="هذا السيرفر يتطلب فتح نافذة خارجية لضمان الجودة" />
      ) : null}

      {isLoading && activeUrl && !isStrictHost ? (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-zinc-900">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="text-sm font-medium text-zinc-400">جاري تحميل المشغّل…</span>
        </div>
      ) : null}

      {!isStrictHost && activeUrl ? (
        <iframe
          key={iframeSrc}
          src={iframeSrc}
          title="مشغّل الفيديو"
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="no-referrer"
          className="absolute inset-0 z-0 h-full w-full border-none"
          onLoad={() => {
            setDidLoad(true);
            setIsLoading(false);
            setIsStuck(false);
          }}
        />
      ) : (
        <div className="flex h-full min-h-[200px] items-center justify-center text-sm font-bold text-zinc-500">
          لا يوجد رابط بث
        </div>
      )}

      {isStuck && !isStrictHost && activeUrl ? (
        <PremiumFallback message="السيرفر يستغرق وقتاً طويلاً" />
      ) : null}
    </div>
  );
}
