import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';

export const metadata: Metadata = {
  title: 'Student Resources',
};

export default function Page() {
  return (
    <Placeholder
      title="Student Resources"
      phase={3}
      description="Find a tutor by subject and class, and request tutoring."
    />
  );
}
