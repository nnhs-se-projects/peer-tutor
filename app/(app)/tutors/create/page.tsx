import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Add Tutor',
};

export default async function Page() {
  await requireRole('admin');

  return (
    <Placeholder
      title="Add Tutor"
      phase={5}
      description="Admins add a tutor."
    />
  );
}
