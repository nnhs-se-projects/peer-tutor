import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Admin Attendance',
};

export default async function Page() {
  await requireRole('admin');

  return (
    <Placeholder
      title="Admin Attendance"
      phase={4}
      description="Fix a saved attendance record, and start a new semester."
    />
  );
}
