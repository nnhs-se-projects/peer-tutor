import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';

export const metadata: Metadata = {
  title: 'Teacher Resources',
};

export default function Page() {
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
