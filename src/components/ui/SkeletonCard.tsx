"use client";

import { cn } from "@/lib/utils";

interface SkeletonCardProps {
  className?: string;
  variant?: "poster" | "video";
}

export default function SkeletonCard({ className, variant = "poster" }: SkeletonCardProps) {
  return (
    <div className={cn("flex flex-col gap-3 w-full", className)}>
      {/* Placeholder */}
      <div className={cn(
        "relative w-full rounded-2xl bg-zinc-900 animate-pulse overflow-hidden border border-white/5",
        variant === "poster" ? "aspect-[2/3]" : "aspect-video"
      )}>
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/50 to-transparent" />
      </div>
      
      {/* Content Placeholders */}
      <div className="space-y-2 px-1">
        {/* Title line */}
        <div className="h-4 w-3/4 rounded-md bg-zinc-900 animate-pulse" />
        
        {/* Metadata line */}
        <div className="flex justify-between items-center pt-1">
          <div className="h-3 w-1/4 rounded-md bg-zinc-900 animate-pulse" />
          <div className="h-3 w-1/3 rounded-md bg-zinc-900 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
