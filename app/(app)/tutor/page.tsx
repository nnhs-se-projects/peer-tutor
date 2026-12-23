import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Tutor Resources',
};

export default async function Page() {
  await requireRole('tutor');

  return (
    <Placeholder
      title="Tutor Resources"
      phase={3}
      description="Your claimed requests and the general request board."
      links={[
        { label: 'Session Form', href: '/tutor/sessions/new' },
        { label: 'Expertise Form', href: '/tutor/expertise' },
        { label: 'Tutor Attendance', href: '/tutor/attendance' },
      ]}
    />
  );
}
