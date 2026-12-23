import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';

export const metadata: Metadata = {
  title: 'Tutor Attendance',
};

export default function Page() {
  return (
    <Placeholder
      title="Tutor Attendance"
      phase={3}
      description="Your days missed and session history. Leads can look up any tutor."
    />
  );
}
