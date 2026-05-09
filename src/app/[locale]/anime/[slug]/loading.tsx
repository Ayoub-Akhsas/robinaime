export default function AnimeDetailsLoading() {
  return (
    <main className="min-h-screen pb-20 bg-[#09090b]">
      {/* Navbar Placeholder */}
      <div className="h-20" />

      {/* Hero Section Skeleton */}
      <div className="relative pt-24 md:pt-32 pb-16 overflow-hidden">
        <div className="container mx-auto px-4 md:px-8 relative z-10">
          <div className="flex flex-col lg:flex-row gap-12">
            
            {/* Poster Card Skeleton */}
            <div className="w-full lg:w-[320px] shrink-0 mx-auto lg:mx-0">
              <div className="aspect-[2/3] rounded-3xl bg-zinc-900 animate-pulse border border-white/5" />
            </div>

            {/* Anime Information Skeleton */}
            <div className="flex-1 space-y-8">
              <div className="space-y-4">
                {/* Title */}
                <div className="h-12 w-3/4 rounded-2xl bg-zinc-800 animate-pulse" />
                {/* Arabic Title */}
                <div className="h-6 w-1/2 rounded-xl bg-zinc-900 animate-pulse" />
                
                {/* Genres */}
                <div className="flex gap-2 pt-2">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-8 w-20 rounded-full bg-zinc-900 animate-pulse" />
                  ))}
                </div>
              </div>

              {/* Synopsis */}
              <div className="space-y-3 pt-4">
                <div className="h-6 w-24 rounded bg-zinc-800 animate-pulse" />
                <div className="space-y-2">
                  <div className="h-4 w-full rounded bg-zinc-900 animate-pulse" />
                  <div className="h-4 w-full rounded bg-zinc-900 animate-pulse" />
                  <div className="h-4 w-2/3 rounded bg-zinc-900 animate-pulse" />
                </div>
              </div>

              {/* Metadata Grid Skeleton */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 py-8 border-y border-white/5">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="space-y-2">
                    <div className="h-3 w-16 rounded bg-zinc-800 animate-pulse" />
                    <div className="h-4 w-24 rounded bg-zinc-900 animate-pulse" />
                  </div>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 pt-4">
                <div className="h-14 w-40 rounded-2xl bg-zinc-800 animate-pulse" />
                <div className="h-14 w-40 rounded-2xl bg-zinc-900 animate-pulse border border-white/5" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Episodes Section Skeleton */}
      <div className="container mx-auto px-4 md:px-8 mt-12">
        <div className="h-8 w-40 rounded-lg bg-zinc-800 animate-pulse mb-6" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-zinc-900 animate-pulse border border-white/5" />
          ))}
        </div>
      </div>
    </main>
  );
}
