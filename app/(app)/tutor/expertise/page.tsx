import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Expertise Form',
};

export default async function Page() {
  await requireRole('tutor');

  return (
    <Placeholder
      title="Expertise Form"
      phase={3}
      description="Your lunch period, days and the classes you can tutor."
    />
  );
}
