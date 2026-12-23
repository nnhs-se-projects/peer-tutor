import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Teacher Resources',
};

export default async function Page() {
  await requireRole('teacher');

  return (
    <Placeholder
      title="Teacher Resources"
      phase={5}
      description="The tutor and session tables."
      links={[
        { label: 'Tutor Database Table', href: '/tutors' },
        { label: 'Session Database Table', href: '/sessions' },
      ]}
    />
  );
}
