import { NextResponse } from "next/server";
import { episodeDetailUrl, serversFromEpisodeApiPayload } from "@/lib/episodeLiveServers";

export const dynamic = "force-dynamic";

const UPSTREAM_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Referer: "https://witanime.you/",
  Origin: "https://witanime.you",
  Accept: "application/json,text/plain;q=0.9,*/*;q=0.8",
};

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!id || !/^\d+$/.test(id)) {
    return NextResponse.json({ error: "invalid_episode_id" }, { status: 400 });
  }

  const url = episodeDetailUrl(parseInt(id, 10));
  let res: Response;
  try {
    res = await fetch(url, { headers: UPSTREAM_HEADERS, cache: "no-store" });
  } catch {
    return NextResponse.json({ error: "upstream_unreachable" }, { status: 502 });
  }

  if (!res.ok) {
    return NextResponse.json(
      { error: "upstream_http", status: res.status },
      { status: res.status === 404 ? 404 : 502 },
    );
  }

  let body: unknown;
  try {
    body = await res.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 502 });
  }

  const servers = serversFromEpisodeApiPayload(body);
  return NextResponse.json({ servers });
}
