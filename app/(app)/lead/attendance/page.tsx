import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Attendance Tracker',
};

export default async function Page() {
  await requireRole('lead');

  return (
    <Placeholder
      title="Attendance Tracker"
      phase={4}
      description="Take attendance for a lunch period."
    />
  );
}
