import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Tutor Requests',
};

export default async function Page() {
  await requireRole('admin');

  return (
    <Placeholder
      title="Tutor Requests"
      phase={5}
      description="Every tutoring request, by status."
    />
  );
}
