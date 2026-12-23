import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';

export const metadata: Metadata = {
  title: 'Tutor Session Form',
};

export default function Page() {
  return (
    <Placeholder
      title="Tutor Session Form"
      phase={3}
      description="Log a tutoring session, optionally filled in from a claimed request."
    />
  );
}
