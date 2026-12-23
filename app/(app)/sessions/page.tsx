import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';

export const metadata: Metadata = {
  title: 'Session Table',
};

export default function Page() {
  return (
    <Placeholder
      title="Session Table"
      phase={5}
      description="Every logged session, with sorting, search within a column, and exports."
    />
  );
}
