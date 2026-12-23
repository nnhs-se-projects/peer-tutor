import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';

export const metadata: Metadata = {
  title: 'Leaderboard',
};

export default function Page() {
  return (
    <Placeholder
      title="Leaderboard"
      phase={3}
      description="The podium and the top 15 tutors by sessions."
    />
  );
}
