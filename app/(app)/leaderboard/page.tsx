import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Leaderboard',
};

export default async function Page() {
  await requireRole('student');

  return (
    <Placeholder
      title="Leaderboard"
      phase={3}
      description="The podium and the top 15 tutors by sessions."
    />
  );
}
