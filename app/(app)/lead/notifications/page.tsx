import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';

export const metadata: Metadata = {
  title: 'Absence Notifications',
};

export default function Page() {
  return (
    <Placeholder
      title="Absence Notifications"
      phase={4}
      description="Tutors with many absences, and a form to message tutors."
    />
  );
}
