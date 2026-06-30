/**
 * Skeleton loading placeholders, matching the established glow-card visual
 * language (rounded corners, surface colors) rather than a generic spinner
 * or blank "Loading..." text. Shapes mirror the real content's layout, so
 * the page doesn't visually "jump" once data arrives.
 */

function Shimmer({ className = "" }: { className?: string }) {
  return (
    <div
      className={`bg-surface-hover rounded-md animate-pulse ${className}`}
      aria-hidden="true"
    />
  );
}

export function StatCardSkeleton() {
  return (
    <div className="glow-card rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <Shimmer className="h-4 w-20" />
        <Shimmer className="w-7 h-7 rounded-lg" />
      </div>
      <Shimmer className="h-8 w-16" />
    </div>
  );
}

export function DatasetCardSkeleton() {
  return (
    <div className="flex items-center justify-between bg-surface border border-border rounded-xl px-5 py-4">
      <div className="flex items-center gap-3">
        <Shimmer className="w-8 h-8 rounded-lg" />
        <div className="space-y-1.5">
          <Shimmer className="h-4 w-40" />
          <Shimmer className="h-3 w-24" />
        </div>
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <div className="mb-8 space-y-2">
        <Shimmer className="h-7 w-48" />
        <Shimmer className="h-4 w-64" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
      </div>
      <div className="space-y-2.5">
        <Shimmer className="h-4 w-28 mb-3" />
        <DatasetCardSkeleton />
        <DatasetCardSkeleton />
      </div>
    </div>
  );
}

export function ConversationListSkeleton() {
  return (
    <div className="px-2 space-y-1.5">
      {[0, 1, 2].map((i) => (
        <Shimmer key={i} className="h-9 w-full rounded-lg" />
      ))}
    </div>
  );
}

