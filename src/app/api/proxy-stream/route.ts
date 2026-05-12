import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
/** Vercel: allow slow upstream HTML (adjust plan limits if needed). */
export const maxDuration = 60;

/**
 * Desktop Chrome fingerprint — many embed hosts (e.g. Yonaplay) gate on User-Agent / client hints.
 * Keep in sync with a widely deployed stable channel string.
 */
const UPSTREAM_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Referer: "https://witanime.pics/",
  Origin: "https://witanime.pics",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9,ar;q=0.8",
  "Accept-Encoding": "gzip, deflate, br",
  "Sec-Ch-Ua": '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
  "Sec-Ch-Ua-Mobile": "?0",
  "Sec-Ch-Ua-Platform": '"Windows"',
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "cross-site",
  "Sec-Fetch-User": "?1",
  "Upgrade-Insecure-Requests": "1",
};

/**
 * Strip framing / CSP from upstream so our iframe can render; duplicate length/body headers removed.
 * `NEXT_PUBLIC_SITE_URL` drives `accessControlAllowOrigin` (with `*` fallback); root `layout.tsx` uses it for `metadataBase`.
 */
const DROP_RESPONSE_HEADERS = new Set([
  "content-security-policy",
  "content-security-policy-report-only",
  "x-frame-options",
  "frame-options",
  "strict-transport-security",
  "transfer-encoding",
  "content-length",
  "connection",
]);

const DEFAULT_PUBLIC_ORIGIN = "https://robinanime.fun";

function publicSiteOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return DEFAULT_PUBLIC_ORIGIN;
  try {
    return new URL(raw).origin;
  } catch {
    return DEFAULT_PUBLIC_ORIGIN;
  }
}

/**
 * Prefer echoing `NEXT_PUBLIC_SITE_URL` origin (same tab as production) or localhost; otherwise `*`
 * so nested requests inside proxied documents do not fail CORS.
 */
function accessControlAllowOrigin(request: NextRequest): string {
  const configured = publicSiteOrigin();
  const origin = request.headers.get("origin");
  if (!origin) return "*";
  if (origin === configured) return origin;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return origin;
  return "*";
}

function applyProxyResponseHeaders(request: NextRequest, headers: Headers): void {
  headers.set("Access-Control-Allow-Origin", accessControlAllowOrigin(request));
  headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type");
  headers.set("Vary", "Origin");
  /** Non-standard; ignored by strict browsers. Our CSP governs framing. */
  headers.set("X-Frame-Options", "ALLOWALL");
  headers.set("Content-Security-Policy", "frame-ancestors *;");
}

function isAllowedTarget(href: string): boolean {
  try {
    const u = new URL(href);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    const h = u.hostname.toLowerCase();
    if (h === "localhost" || h === "127.0.0.1" || h === "0.0.0.0" || h.endsWith(".local")) return false;
    return true;
  } catch {
    return false;
  }
}

function toAbsoluteResource(val: string, pageUrl: string): string | null {
  const t = val.trim();
  if (!t || t.startsWith("#") || /^javascript:/i.test(t) || /^data:/i.test(t) || /^mailto:/i.test(t)) {
    return null;
  }
  /** Already has own scheme */
  if (/^https?:\/\//i.test(t)) return null;
  try {
    const abs = new URL(t, pageUrl).href;
    return abs === t ? null : abs;
  } catch {
    return null;
  }
}

function rewriteSrcsetValue(val: string, pageUrl: string): string {
  return val
    .split(",")
    .map((part) => {
      const trimmed = part.trim();
      if (!trimmed) return part;
      const sp = trimmed.search(/\s/);
      const urlPart = sp >= 0 ? trimmed.slice(0, sp).trim() : trimmed;
      const rest = sp >= 0 ? trimmed.slice(sp) : "";
      const abs = toAbsoluteResource(urlPart, pageUrl);
      return abs ? `${abs}${rest}` : trimmed;
    })
    .join(", ");
}

const ATTR_NAMES =
  "src|href|poster|action|srcset|imagesrcset|data-src|data-href|data-url|data-srcset|data-original|data-lazy-src|data-player|data-file|cite";

/**
 * Attribute-based rewrites: `//host/...`, `/path`, and relative paths → absolute against `pageUrl`.
 */
function rewriteQuotedAttributes(html: string, pageUrl: string): string {
  const attrRe = new RegExp(
    `\\b(${ATTR_NAMES})\\s*=\\s*(["'])((?:(?!\\2).)*?)\\2`,
    "gi",
  );
  return html.replace(attrRe, (full, attr: string, q: string, val: string) => {
    const key = (attr as string).toLowerCase();
    if (key === "srcset" || key === "data-srcset" || key === "imagesrcset") {
      const next = rewriteSrcsetValue(val, pageUrl);
      return next === val ? full : `${attr}=${q}${next}${q}`;
    }
    const abs = toAbsoluteResource(val, pageUrl);
    return abs ? `${attr}=${q}${abs}${q}` : full;
  });
}

/**
 * Unquoted attribute values (common on minified embeds).
 */
function rewriteUnquotedAttributes(html: string, pageUrl: string): string {
  const re = new RegExp(`\\b(${ATTR_NAMES})\\s*=\\s*([^\\s>"']+)`, "gi");
  return html.replace(re, (full, attr: string, val: string) => {
    const key = attr.toLowerCase();
    if (key === "srcset" || key === "data-srcset" || key === "imagesrcset") return full;
    const abs = toAbsoluteResource(val, pageUrl);
    return abs ? `${attr}=${abs}` : full;
  });
}

function rewriteCssUrls(html: string, pageUrl: string): string {
  return html.replace(/\burl\s*\(\s*(["']?)([^"')]+?)\1\s*\)/gi, (match, q: string, inner: string) => {
    const t = inner.trim();
    if (!t || t.startsWith("#") || /^data:/i.test(t) || /^about:/i.test(t)) return match;
    if (/^https?:\/\//i.test(t)) return match;
    try {
      const abs = new URL(t, pageUrl).href;
      return abs === t ? match : `url(${q}${abs}${q})`;
    } catch {
      return match;
    }
  });
}

/**
 * Extra pass: `src=//host/...` (no quotes around value) and similar `href=//...` seen on some minified embeds.
 */
function rewriteProtocolRelativeUnquoted(html: string, pageUrl: string): string {
  const page = new URL(pageUrl);
  const scheme = page.protocol === "http:" ? "http:" : "https:";
  return html.replace(
    /\b(src|href|poster)\s*=\s*(\/\/[^\s>"']+)/gi,
    (_full, attr: string, val: string) => {
      const abs = `${scheme}${val}`;
      return `${attr}=${abs}`;
    },
  );
}

function rewriteHtmlResourceUrls(html: string, pageUrl: string): string {
  let out = rewriteQuotedAttributes(html, pageUrl);
  out = rewriteUnquotedAttributes(out, pageUrl);
  out = rewriteCssUrls(out, pageUrl);
  out = rewriteProtocolRelativeUnquoted(out, pageUrl);
  return out;
}

function isProbablyHtml(contentType: string | null): boolean {
  if (!contentType) return false;
  return contentType.toLowerCase().includes("text/html");
}

function copyUpstreamHeaders(upstream: Response, out: Headers): void {
  upstream.headers.forEach((value, key) => {
    const k = key.toLowerCase();
    if (DROP_RESPONSE_HEADERS.has(k)) return;
    if (k === "set-cookie") return;
    out.set(key, value);
  });
}

export async function OPTIONS(request: NextRequest) {
  const headers = new Headers();
  applyProxyResponseHeaders(request, headers);
  return new NextResponse(null, { status: 204, headers });
}

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("url");
  if (!raw || raw.length > 12_000) {
    return NextResponse.json({ error: "missing_or_invalid_url" }, { status: 400 });
  }

  let target: string;
  try {
    target = decodeURIComponent(raw);
  } catch {
    return NextResponse.json({ error: "bad_encoding" }, { status: 400 });
  }

  if (!isAllowedTarget(target)) {
    return NextResponse.json({ error: "url_not_allowed" }, { status: 400 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      headers: UPSTREAM_HEADERS,
      redirect: "follow",
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "upstream_fetch_failed" }, { status: 502 });
  }

  const outHeaders = new Headers();
  copyUpstreamHeaders(upstream, outHeaders);
  outHeaders.set("Cache-Control", "no-store, max-age=0");
  applyProxyResponseHeaders(request, outHeaders);

  if (!outHeaders.has("Content-Type")) {
    const sniff = upstream.headers.get("Content-Type") ?? "text/html; charset=utf-8";
    outHeaders.set("Content-Type", sniff);
  }

  const ct = upstream.headers.get("Content-Type");

  if (isProbablyHtml(ct)) {
    const text = await upstream.text();
    const rewritten = rewriteHtmlResourceUrls(text, target);
    return new NextResponse(rewritten, { status: upstream.status, headers: outHeaders });
  }

  if (!upstream.body) {
    const buf = await upstream.arrayBuffer();
    return new NextResponse(buf, { status: upstream.status, headers: outHeaders });
  }

  return new NextResponse(upstream.body, { status: upstream.status, headers: outHeaders });
}
