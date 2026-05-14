import type { Server } from "@/lib/api";

const EXCLUDED_WATCH_SERVERS = ["gofile", "workupload", "yonaplay"];

/** Lowercased name + URL for matching when labels are missing or generic. */
function haystack(s: Server): string {
  return `${s.name || ""} ${s.url || ""}`.toLowerCase();
}

/** Strict dedupe by normalized label (trim + lowercase). Keeps e.g. `mp4upload` vs `mp4upload (FHD)` as separate entries. */
function dedupeByName(servers: Server[]): Server[] {
  return Array.from(
    new Map(servers.map((s) => [(s.name || "").trim().toLowerCase(), s])).values(),
  );
}

/**
 * Split episode servers into iframe streaming vs external download links.
 * Streaming: known embed hosts (Mp4Upload, DoodStream, …) or obvious embed URL shapes.
 * Download: names/URLs suggesting files, Drive, or direct media.
 */
export function categorizeWatchServers(servers: Server[]): {
  streaming: Server[];
  downloads: Server[];
} {
  const streaming: Server[] = [];
  const downloads: Server[] = [];

  for (const s of servers) {
    if (!s?.url?.trim()) continue;
    const h = haystack(s);
    const url = (s.url || "").toLowerCase();
    const serverName = (s.name || "").toLowerCase();

    let bucket: "stream" | "download" = "stream";

    // The source site excludes some file-hosting mirrors from the Watch list.
    if (EXCLUDED_WATCH_SERVERS.some((excluded) => serverName.includes(excluded) || url.includes(excluded))) {
      bucket = "download";
    }
    // 1) Known streaming / embed providers (check before “direct” to avoid mis-classifying embeds)
    else if (
      /mp4upload|yourupload|vidoza|doodstream|\bdood\.(so|ws|to|pm|re|com|watch)\b|fembed|fe-?embed/.test(h) ||
      /streamtape|mixdrop|upstream|vidbom|govid|streamwish|o(?:ny)?load|sbembed|awish|uqload|voe\.|videzz|embedrise/.test(
        h,
      ) ||
      /youtube\.com\/(embed|watch)|youtu\.be/.test(h) ||
      /vk\.com\/video_ext/.test(h)
    ) {
      bucket = "stream";
    }
    // 2) Explicit download signals (name or URL)
    else if (
      /\bdownload\b/.test(h) ||
      /\bgdrive\b/.test(h) ||
      /\bdirect\b/.test(h) ||
      /drive\.google\.com\/(file\/d\/|open\?id=|uc\?)/.test(url) ||
      /docs\.google\.com\/uc\?export=download/.test(url) ||
      /googleusercontent\.com/.test(url) ||
      /mega\.nz|mediafire\.com|1fichier|zippyshare|pixeldrain|krakenfiles/.test(url) ||
      /\.(mp4|mkv|webm|avi)(\?|#|$)/i.test(url)
    ) {
      bucket = "download";
    }
    // 3) URL shape: common embed paths without a known brand
    else if (/\/(embed|e)\/|player\.php|iframe\.php|\/v\/|watch\?v=/.test(url)) {
      bucket = "stream";
    }
    // 4) Default: treat as streaming so the in-page player is preferred
    else {
      bucket = "stream";
    }

    if (bucket === "download") downloads.push(s);
    else streaming.push(s);
  }

  const finalStream = dedupeByName(streaming);
  const finalDownload = dedupeByName(downloads);

  return { streaming: finalStream, downloads: finalDownload };
}
