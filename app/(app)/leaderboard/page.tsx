import { Metadata } from 'next';
import { requireRole } from '@/app/lib/session';
import { fetchLeaderboard } from '@/app/lib/data/leaderboard';
import Podium from '@/app/ui/leaderboard/podium';
import LeaderboardTable from '@/app/ui/leaderboard/leaderboard-table';

export const metadata: Metadata = {
  title: 'Leaderboard',
};

export default async function Page() {
  await requireRole('student');
  const entries = await fetchLeaderboard(15);

  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-center text-4xl font-bold text-white">Welcome to Huskie Peer Tutoring!</h1>
      <div className="w-full rounded-xl border border-white/10 bg-white/95 p-6 shadow-[0_6px_18px_rgba(0,0,0,0.2)]">
        {entries.length === 0 ? (
          <p className="py-8 text-center text-gray-500">No sessions have been logged yet.</p>
        ) : (
          <>
            <Podium top3={entries.slice(0, 3)} />
            <LeaderboardTable entries={entries} />
          </>
        )}
      </div>
    </main>
  );
}
