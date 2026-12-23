'use client';

import { useEffect } from 'react';

// What error.tsx shows when a page's data couldn't be loaded (the journal's error page).
export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="container mx-auto px-4 py-8">
      <div className="mx-auto max-w-xl rounded-lg bg-white/95 p-6 text-center shadow-lg">
        <h2 className="mb-2 text-2xl font-bold text-gray-800">Something went wrong!</h2>
        <p className="mb-4 text-gray-600">{error.message || 'The page could not be loaded.'}</p>
        <button onClick={() => reset()} className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-400">
          Try again
        </button>
      </div>
    </main>
  );
}
