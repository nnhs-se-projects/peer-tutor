import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Admin Resources',
};

export default async function Page() {
  await requireRole('admin');

  return (
    <Placeholder
      title="Admin Resources"
      phase={5}
      description="Recent sessions, and links to the admin pages."
      links={[
        { label: 'User Roles', href: '/admin/users' },
        { label: 'Tutor Requests', href: '/admin/requests' },
        { label: 'Attendance', href: '/admin/attendance' },
        { label: 'Tutor Table', href: '/tutors' },
      ]}
    />
  );
}
