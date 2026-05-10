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
  outHeaders.set("Cache-Control", "no-store, max-age=0");

  upstream.headers.forEach((value, key) => {
    const k = key.toLowerCase();
    if (DROP_RESPONSE_HEADERS.has(k)) return;
    if (k === "set-cookie") return;
    outHeaders.set(key, value);
  });

  if (!outHeaders.has("Content-Type")) {
    const sniff = upstream.headers.get("Content-Type") ?? "text/html; charset=utf-8";
    outHeaders.set("Content-Type", sniff);
  }

  if (!upstream.body) {
    const buf = await upstream.arrayBuffer();
    return new NextResponse(buf, { status: upstream.status, headers: outHeaders });
  }

  return new NextResponse(upstream.body, { status: upstream.status, headers: outHeaders });
}
