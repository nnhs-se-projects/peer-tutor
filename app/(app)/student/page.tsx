import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Student Resources',
};

export default async function Page() {
  await requireRole('student');

  return (
    <Placeholder
      title="Student Resources"
      phase={3}
      description="Find a tutor by subject and class, and request tutoring."
    />
  );
}
