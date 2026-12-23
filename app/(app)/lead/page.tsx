import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Tutor Leader Resources',
};

export default async function Page() {
  await requireRole('lead');

  return (
    <Placeholder
      title="Tutor Leader Resources"
      phase={4}
      description="Take attendance and notify tutors about absences."
      links={[
        { label: 'Attendance Tracker', href: '/lead/attendance' },
        { label: 'Send Notification Email', href: '/lead/notifications' },
      ]}
    />
  );
}
