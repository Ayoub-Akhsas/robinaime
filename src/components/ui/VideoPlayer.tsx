"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

interface VideoPlayerProps {
  url: string;
}

export default function VideoPlayer({ url }: VideoPlayerProps) {
  const [isLoading, setIsLoading] = useState(true);

  return (
    <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden border border-zinc-800 shadow-2xl">
      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900 z-10 gap-3">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <span className="text-zinc-400 font-medium text-sm">Loading Player...</span>
        </div>
      )}
      <iframe
        src={url}
        allowFullScreen
        // Sandbox tokens are deliberately minimal:
        //   allow-scripts        — the embedded player needs to run JS to play video
        //   allow-same-origin    — the player needs to read its own cookies/storage
        //   allow-forms          — some embeds submit a quality/server selector form
        //   allow-presentation   — enables Cast / Picture-in-Picture handoff
        // Notably absent: allow-popups, allow-popups-to-escape-sandbox,
        // allow-top-navigation. Those would let a hostile embed open ad-popunders
        // or hijack the parent window's location.
        sandbox="allow-scripts allow-same-origin allow-forms allow-presentation"
        // Don't leak our hostname or the user's path/query to the third-party embed.
        referrerPolicy="no-referrer"
        className="w-full h-full border-none absolute inset-0 z-0"
        onLoad={() => setIsLoading(false)}
      />
    </div>
  );
}
