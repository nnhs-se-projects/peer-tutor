import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';

export const metadata: Metadata = {
  title: 'Expertise Form',
};

export default function Page() {
  return (
    <Placeholder
      title="Expertise Form"
      phase={3}
      description="Your lunch period, days and the classes you can tutor."
    />
  );
}
