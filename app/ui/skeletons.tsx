// Loading placeholders, shown by loading.tsx while a page fetches its data (the journal's
// shimmer, defined in global.css).
const shimmer =
  'before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_2s_infinite] before:bg-gradient-to-r before:from-transparent before:via-white/60 before:to-transparent';

export function LeaderboardSkeleton() {
  return (
    <main className="container mx-auto px-4 py-8">
      <div className="mx-auto mb-8 h-10 w-2/3 rounded-lg bg-white/30" />
      <div className={`relative w-full overflow-hidden rounded-xl bg-white/95 p-6 shadow-lg ${shimmer}`}>
        <div className="mb-12 flex items-end justify-center gap-8 py-8">
          <div className="h-56 w-32 rounded-t-lg bg-gray-200" />
          <div className="h-72 w-32 rounded-t-lg bg-gray-200" />
          <div className="h-48 w-32 rounded-t-lg bg-gray-200" />
        </div>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="mb-2 h-16 rounded bg-gray-100" />
        ))}
      </div>
    </main>
  );
}

export function RequestListSkeleton() {
  return (
    <div className={`relative space-y-4 overflow-hidden ${shimmer}`}>
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="h-32 rounded-lg bg-gray-100" />
      ))}
    </div>
  );
}

export function TableSkeleton({ title }: { title: string }) {
  return (
    <main className="mx-auto w-full max-w-[1600px] px-4 py-8">
      <h1 className="mb-8 text-center text-4xl font-bold text-white">{title}</h1>
      <div className={`relative overflow-hidden rounded-lg bg-white/95 p-6 shadow-lg ${shimmer}`}>
        <div className="mb-4 h-10 w-64 rounded bg-gray-200" />
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="mb-2 h-10 rounded bg-gray-100" />
        ))}
      </div>
    </main>
  );
}
