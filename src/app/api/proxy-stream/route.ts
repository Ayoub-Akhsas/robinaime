import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const UPSTREAM_HEADERS = {
  Referer: "https://witanime.you/",
  Origin: "https://witanime.you",
} as const;

const STRIP_RESPONSE_HEADERS = new Set([
  "x-frame-options",
  "content-security-policy",
  "content-security-policy-report-only",
]);

const PROXY_PREFIX = "/api/proxy-stream?url=";

/** Attributes whose URL values should be resolved to absolute URLs. */
const ATTR_NAMES = "src|href|action";

function isAllowedTarget(href: string): boolean {
  try {
    const u = new URL(href);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    const h = u.hostname.toLowerCase();
    if (h === "localhost" || h === "127.0.0.1" || h === "0.0.0.0" || h.endsWith(".local")) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function buildResponseHeaders(upstream: Response): Headers {
  const out = new Headers();
  upstream.headers.forEach((value, key) => {
    if (STRIP_RESPONSE_HEADERS.has(key.toLowerCase())) return;
    out.append(key, value);
  });
  out.set("Access-Control-Allow-Origin", "*");
  return out;
}

function isProbablyHtml(contentType: string | null): boolean {
  if (!contentType) return false;
  return contentType.toLowerCase().includes("text/html");
}

function shouldSkipAttrValue(val: string): boolean {
  const t = val.trim();
  if (!t || t.startsWith("#")) return true;
  if (/^javascript:/i.test(t)) return true;
  if (/^data:/i.test(t)) return true;
  if (/^mailto:/i.test(t)) return true;
  if (/^about:/i.test(t)) return true;
  if (/^blob:/i.test(t)) return true;
  if (t.startsWith(PROXY_PREFIX) || t.includes("/api/proxy-stream?url=")) return true;
  return false;
}

function resolveToAbsolute(val: string, pageUrl: string): string | null {
  const t = val.trim();
  if (/^https?:\/\//i.test(t)) return t;
  if (/^\/\//.test(t)) {
    try {
      const base = new URL(pageUrl);
      const scheme = base.protocol === "http:" ? "http:" : "https:";
      return `${scheme}${t}`;
    } catch {
      return null;
    }
  }
  try {
    return new URL(t, pageUrl).href;
  } catch {
    return null;
  }
}

function getBaseUrl(pageUrl: string): string {
  try {
    const u = new URL(pageUrl);
    return `${u.protocol}//${u.host}`;
  } catch {
    return "";
  }
}

/** Resolve a relative attribute value to its absolute URL on the origin domain (no proxy). */
function toDirectAbsoluteUrl(val: string, pageUrl: string): string | null {
  if (shouldSkipAttrValue(val)) return null;
  const absolute = resolveToAbsolute(val, pageUrl);
  if (!absolute || !/^https?:\/\//i.test(absolute)) return null;
  return absolute;
}

function rewriteHtmlAssetAttrs(html: string, pageUrl: string): string {
  const reDouble = new RegExp(`\\b(${ATTR_NAMES})\\s*=\\s*"([^"]*)"`, "gi");
  let out = html.replace(reDouble, (full, attr: string, val: string) => {
    const p = toDirectAbsoluteUrl(val, pageUrl);
    return p !== null ? `${attr}="${p}"` : full;
  });

  const reSingle = new RegExp(`\\b(${ATTR_NAMES})\\s*=\\s*'([^']*)'`, "gi");
  out = out.replace(reSingle, (full, attr: string, val: string) => {
    const p = toDirectAbsoluteUrl(val, pageUrl);
    return p !== null ? `${attr}='${p}'` : full;
  });

  const reUnquoted = new RegExp(`\\b(${ATTR_NAMES})\\s*=\\s*([^\\s>"']+)`, "gi");
  out = out.replace(reUnquoted, (full, attr: string, val: string) => {
    const p = toDirectAbsoluteUrl(val, pageUrl);
    return p !== null ? `${attr}="${p}"` : full;
  });

  return out;
}

/** Rewrite url(...) references inside CSS text to absolute URLs. */
function rewriteCssUrls(css: string, pageUrl: string): string {
  return css.replace(
    /url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi,
    (full, quote: string, rawUrl: string) => {
      const trimmed = rawUrl.trim();
      if (
        !trimmed ||
        /^data:/i.test(trimmed) ||
        /^https?:\/\//i.test(trimmed) ||
        /^\/\//.test(trimmed)
      ) {
        return full;
      }
      const abs = resolveToAbsolute(trimmed, pageUrl);
      if (abs && /^https?:\/\//i.test(abs)) {
        return `url(${quote}${abs}${quote})`;
      }
      return full;
    },
  );
}

/** Rewrite url() inside <style> blocks. */
function rewriteStyleBlocks(html: string, pageUrl: string): string {
  return html.replace(
    /<style([^>]*)>([\s\S]*?)<\/style>/gi,
    (_full, attrs: string, css: string) =>
      `<style${attrs}>${rewriteCssUrls(css, pageUrl)}</style>`,
  );
}

/** Rewrite url() inside inline style="..." attributes. */
function rewriteInlineStyles(html: string, pageUrl: string): string {
  return html.replace(/style\s*=\s*"([^"]*)"/gi, (full, val: string) => {
    const rewritten = rewriteCssUrls(val, pageUrl);
    return rewritten !== val ? `style="${rewritten}"` : full;
  });
}

/**
 * Rewrite quoted string literals inside <script> blocks that look like
 * relative URL paths (start with / but not //).
 */
function rewriteScriptPaths(html: string, pageUrl: string): string {
  const base = getBaseUrl(pageUrl);
  if (!base) return html;

  return html.replace(
    /<script([^>]*)>([\s\S]*?)<\/script>/gi,
    (_full, attrs: string, js: string) => {
      const rewritten = js.replace(
        /(["'])(\/(?!\/)[a-zA-Z0-9_\-\/.~:@!$&'()*+,;=%]+)\1/g,
        (_m: string, q: string, path: string) => `${q}${base}${path}${q}`,
      );
      return `<script${attrs}>${rewritten}</script>`;
    },
  );
}

/** Run all HTML-rewriting passes: attributes, CSS, and script paths. */
function rewriteHtml(html: string, pageUrl: string): string {
  let out = rewriteHtmlAssetAttrs(html, pageUrl);
  out = rewriteStyleBlocks(out, pageUrl);
  out = rewriteInlineStyles(out, pageUrl);
  out = rewriteScriptPaths(out, pageUrl);
  return out;
}

function stripBodyLengthHints(headers: Headers): void {
  headers.delete("content-length");
  headers.delete("content-encoding");
  headers.delete("transfer-encoding");
}

export async function OPTIONS() {
  const headers = new Headers();
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "*");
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
      headers: { ...UPSTREAM_HEADERS },
      redirect: "follow",
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "upstream_fetch_failed" }, { status: 502 });
  }

  const headers = buildResponseHeaders(upstream);
  headers.set("Cache-Control", "no-store, max-age=0");

  const ct = upstream.headers.get("Content-Type");
  if (isProbablyHtml(ct)) {
    const text = await upstream.text();
    const rewritten = rewriteHtml(text, target);
    stripBodyLengthHints(headers);
    return new NextResponse(rewritten, { status: upstream.status, headers });
  }

  if (!upstream.body) {
    const buf = await upstream.arrayBuffer();
    return new NextResponse(buf, { status: upstream.status, headers });
  }

  return new NextResponse(upstream.body, { status: upstream.status, headers });
}
