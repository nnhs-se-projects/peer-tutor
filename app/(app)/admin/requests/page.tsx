import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';

export const metadata: Metadata = {
  title: 'Tutor Requests',
};

export default function Page() {
  return (
    <Placeholder
      title="Tutor Requests"
      phase={5}
      description="Every tutoring request, by status."
    />
  );
}
