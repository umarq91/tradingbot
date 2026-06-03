"use client";

/** Base shimmer block. Compose these to mirror real layout shapes. */
export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded bg-zinc-800/70 ${className}`}
      aria-hidden="true"
    />
  );
}

function CardSkeleton() {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-zinc-800 bg-zinc-900/60 p-4">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-8 w-28" />
    </div>
  );
}

function TableSkeleton({ rows = 5, cols = 7 }: { rows?: number; cols?: number }) {
  return (
    <section className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3 w-12" />
      </div>
      <div className="divide-y divide-zinc-800">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="flex items-center gap-4 px-4 py-3">
            {Array.from({ length: cols }).map((_, c) => (
              <Skeleton
                key={c}
                className={`h-4 ${c === 0 ? "w-16" : "flex-1"}`}
              />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

/** Full-page placeholder mirroring the dashboard layout while data loads. */
export function DashboardSkeleton() {
  return (
    <>
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </section>

      <div className="relative left-1/2 right-1/2 -mx-[50vw] w-screen px-4 sm:px-6">
        <Skeleton className="h-[360px] w-full rounded-lg" />
      </div>

      <section className="rounded-lg border border-zinc-800 bg-zinc-950 p-4">
        <Skeleton className="mb-4 h-4 w-28" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Skeleton className="h-16 w-full rounded-md" />
          <Skeleton className="h-16 w-full rounded-md" />
          <Skeleton className="h-16 w-full rounded-md" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Skeleton className="h-12 w-full rounded-md" />
          <Skeleton className="h-12 w-full rounded-md" />
        </div>
      </section>

      <TableSkeleton rows={4} cols={8} />
      <TableSkeleton rows={5} cols={7} />
    </>
  );
}
