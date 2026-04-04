export default function ProfileLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        {/* Header skeleton */}
        <header className="flex items-start gap-4 mb-8">
          <div className="size-16 rounded-xl bg-muted animate-pulse shrink-0" />
          <div className="flex-1 space-y-2 pt-1">
            <div className="h-6 bg-muted rounded-lg animate-pulse w-48" />
            <div className="h-4 bg-muted rounded-lg animate-pulse w-32" />
            <div className="h-5 bg-muted rounded-full animate-pulse w-28 mt-1" />
          </div>
        </header>

        {/* Bio skeleton */}
        <section className="mb-8 space-y-2">
          <div className="h-4 bg-muted rounded animate-pulse w-full" />
          <div className="h-4 bg-muted rounded animate-pulse w-5/6" />
          <div className="h-4 bg-muted rounded animate-pulse w-4/6" />
        </section>

        {/* Specialty skeleton */}
        <section className="mb-10">
          <div className="h-3 bg-muted rounded animate-pulse w-20 mb-4" />
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-7 bg-muted rounded-full animate-pulse"
                style={{ width: `${60 + (i % 3) * 20}px` }}
              />
            ))}
          </div>
        </section>

        {/* Case studies skeleton */}
        <section>
          <div className="h-3 bg-muted rounded animate-pulse w-24 mb-4" />
          <div className="flex flex-col gap-4">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="bg-surface-low rounded-xl border p-6 space-y-3">
                <div className="h-5 bg-muted rounded animate-pulse w-56" />
                <div className="h-4 bg-muted rounded animate-pulse w-full" />
                <div className="h-4 bg-muted rounded animate-pulse w-4/5" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
