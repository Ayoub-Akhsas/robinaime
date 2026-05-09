import SkeletonCard from "@/components/ui/SkeletonCard";

export default function GlobalLoading() {
  return (
    <main className="min-h-screen bg-[#09090b] pb-20">
      {/* Navbar Placeholder (simplified) */}
      <div className="fixed top-0 left-0 right-0 h-20 bg-black/20 backdrop-blur-md border-b border-white/5 z-50" />

      {/* Hero Skeleton */}
      <div className="relative w-full h-[70vh] min-h-[600px] bg-zinc-900 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-900 to-transparent animate-pulse" />
        <div className="container mx-auto px-4 md:px-8 h-full flex flex-col justify-center relative z-10">
          <div className="max-w-2xl space-y-6">
            <div className="h-4 w-32 rounded-full bg-zinc-800 animate-pulse" />
            <div className="h-16 w-full max-w-lg rounded-2xl bg-zinc-800 animate-pulse" />
            <div className="h-24 w-full max-w-md rounded-2xl bg-zinc-800 animate-pulse" />
            <div className="flex gap-4">
              <div className="h-14 w-40 rounded-full bg-zinc-800 animate-pulse" />
              <div className="h-14 w-40 rounded-full bg-zinc-800 animate-pulse" />
            </div>
          </div>
        </div>
      </div>

      {/* Grid Content Skeleton */}
      <div className="container mx-auto px-4 md:px-8 mt-12">
        <div className="flex flex-col gap-8">
          {/* Section Header */}
          <div className="space-y-3">
            <div className="h-8 w-48 rounded-lg bg-zinc-800 animate-pulse" />
            <div className="h-4 w-64 rounded-lg bg-zinc-800 animate-pulse" />
          </div>

          {/* Responsive Grid of Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
            {[...Array(12)].map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
