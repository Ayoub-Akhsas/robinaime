/**
 * Same-origin proxy URL for embeds that block cross-origin iframes (X-Frame-Options / CSP).
 * Official players that must stay first-party are left as direct URLs.
 */
const SKIP_PROXY_HOST_SUFFIXES = [
  "youtube.com",
  "youtu.be",
  "google.com",
  "googleusercontent.com",
  "gstatic.com",
];

function shouldSkipProxy(hostname: string): boolean {
  const h = hostname.toLowerCase();
  for (const s of SKIP_PROXY_HOST_SUFFIXES) {
    if (h === s || h.endsWith(`.${s}`)) return true;
  }
  return false;
}

export function streamIframeSrc(raw: string): string {
  const url = raw.trim();
  if (!url) return "";
  if (url.includes("/api/proxy-stream")) return url;

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return url;
  if (shouldSkipProxy(parsed.hostname)) return url;

  return `/api/proxy-stream?url=${encodeURIComponent(url)}`;
}
