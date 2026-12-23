import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Tutor Attendance',
};

export default async function Page() {
  await requireRole('tutor');

  return (
    <Placeholder
      title="Tutor Attendance"
      phase={3}
      description="Your days missed and session history. Leads can look up any tutor."
    />
  );
}
