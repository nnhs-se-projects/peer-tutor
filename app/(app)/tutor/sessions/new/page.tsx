import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Tutor Session Form',
};

export default async function Page() {
  await requireRole('tutor');

  return (
    <Placeholder
      title="Tutor Session Form"
      phase={3}
      description="Log a tutoring session, optionally filled in from a claimed request."
    />
  );
}
