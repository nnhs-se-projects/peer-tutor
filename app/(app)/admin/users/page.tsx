import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';

export const metadata: Metadata = {
  title: 'User Role Management',
};

export default function Page() {
  return (
    <Placeholder
      title="User Role Management"
      phase={5}
      description="Every user with their role, and a form to add a person by email."
    />
  );
}
