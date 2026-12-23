import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';

export const metadata: Metadata = {
  title: 'Attendance Tracker',
};

export default function Page() {
  return (
    <Placeholder
      title="Attendance Tracker"
      phase={4}
      description="Take attendance for a lunch period."
    />
  );
}
