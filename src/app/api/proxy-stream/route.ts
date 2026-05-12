import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
/** Vercel: allow slow upstream HTML (adjust plan limits if needed). */
export const maxDuration = 60;

const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  Referer: "https://witanime.pics/",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9,ar;q=0.8",
};

/** Strip headers that confuse our same-origin iframe or duplicate body handling. */
const DROP_RESPONSE_HEADERS = new Set([
  "content-security-policy",
  "content-security-policy-report-only",
  "x-frame-options",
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
 * CORS: allow the live site and local dev. Non-browser clients omit Origin — use configured site.
 */
function accessControlAllowOrigin(request: NextRequest): string {
  const configured = publicSiteOrigin();
  const origin = request.headers.get("origin");
  if (!origin) return configured;
  if (origin === configured) return origin;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return origin;
  return configured;
}

function applyProxyResponseHeaders(request: NextRequest, headers: Headers): void {
  const acao = accessControlAllowOrigin(request);
  headers.set("Access-Control-Allow-Origin", acao);
  headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type");
  headers.set("Vary", "Origin");
  /** Non-standard; some stacks use it. Browsers that reject unknown values ignore it. CSP below governs framing. */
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

/**
 * Resolve root-relative and same-page-relative references against the fetched document URL
 * (e.g. Videa embed HTML using `/static/...` → `https://videa.hu/static/...`).
 */
function rewriteHtmlResourceUrls(html: string, pageUrl: string): string {
  let out = html;

  const attrRe = /\b(src|href|poster)\s*=\s*(["'])((?:(?!\2).)*?)\2/gi;
  out = out.replace(attrRe, (full, attr: string, q: string, val: string) => {
    const t = val.trim();
    if (!t || t.startsWith("#") || /^javascript:/i.test(t) || /^data:/i.test(t) || /^mailto:/i.test(t)) {
      return full;
    }
    if (/^(https?:)?\/\//i.test(t)) return full;
    try {
      const abs = new URL(t, pageUrl).href;
      if (abs === t) return full;
      return `${attr}=${q}${abs}${q}`;
    } catch {
      return full;
    }
  });

  out = out.replace(/\burl\s*\(\s*(["']?)([^"')]+?)\1\s*\)/gi, (match, q: string, inner: string) => {
    const t = inner.trim();
    if (!t || t.startsWith("#") || /^(https?:)?\/\//i.test(t) || /^data:/i.test(t) || /^about:/i.test(t)) {
      return match;
    }
    try {
      const abs = new URL(t, pageUrl).href;
      if (abs === t) return match;
      return `url(${q}${abs}${q})`;
    } catch {
      return match;
    }
  });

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
      headers: BROWSER_HEADERS,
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
