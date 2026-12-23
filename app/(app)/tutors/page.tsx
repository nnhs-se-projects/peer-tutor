import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Tutor Table',
};

export default async function Page() {
  await requireRole('teacher');

  return (
    <Placeholder
      title="Tutor Table"
      phase={5}
      description="Every tutor, with sorting, search within a column, and exports."
      links={[
        { label: 'Add Tutor', href: '/tutors/create' },
        { label: 'Edit a tutor (example)', href: '/tutors/example/edit' },
      ]}
    />
  );
}
