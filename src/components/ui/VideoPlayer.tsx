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
        allow="fullscreen; encrypted-media; picture-in-picture"
        allowFullScreen
        // Tokens below match hosts that refuse overly-strict sandboxes (“Sandboxed embed is not allowed”).
        // allow-top-navigation weakens isolation; only load trusted embed URLs from your catalog.
        sandbox="allow-forms allow-pointer-lock allow-same-origin allow-scripts allow-top-navigation"
        referrerPolicy="no-referrer-when-downgrade"
        className="w-full h-full border-none absolute inset-0 z-0"
        onLoad={() => setIsLoading(false)}
      />
    </div>
  );
}
