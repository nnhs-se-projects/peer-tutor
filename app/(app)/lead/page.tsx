import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';

export const metadata: Metadata = {
  title: 'Tutor Leader Resources',
};

export default function Page() {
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
