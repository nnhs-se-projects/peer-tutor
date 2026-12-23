import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';

export const metadata: Metadata = {
  title: 'Tutor Table',
};

export default function Page() {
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
