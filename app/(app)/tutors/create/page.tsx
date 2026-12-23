import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';

export const metadata: Metadata = {
  title: 'Add Tutor',
};

export default function Page() {
  return (
    <Placeholder
      title="Add Tutor"
      phase={5}
      description="Admins add a tutor."
    />
  );
}
