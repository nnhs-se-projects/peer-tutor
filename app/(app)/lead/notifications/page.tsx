import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Absence Notifications',
};

export default async function Page() {
  await requireRole('lead');

  return (
    <Placeholder
      title="Absence Notifications"
      phase={4}
      description="Tutors with many absences, and a form to message tutors."
    />
  );
}
