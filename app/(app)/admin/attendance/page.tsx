import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';

export const metadata: Metadata = {
  title: 'Admin Attendance',
};

export default function Page() {
  return (
    <Placeholder
      title="Admin Attendance"
      phase={4}
      description="Fix a saved attendance record, and start a new semester."
    />
  );
}
