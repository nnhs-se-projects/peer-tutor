import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Session Table',
};

export default async function Page() {
  await requireRole('teacher');

  return (
    <Placeholder
      title="Session Table"
      phase={5}
      description="Every logged session, with sorting, search within a column, and exports."
    />
  );
}
