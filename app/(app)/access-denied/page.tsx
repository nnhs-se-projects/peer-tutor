import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';

export const metadata: Metadata = {
  title: 'Access denied',
};

export default function Page() {
  return (
    <Placeholder
      title="Access denied"
      phase={2}
      description="Shown when your role can't open a page, or when an action isn't allowed in View As."
    />
  );
}
