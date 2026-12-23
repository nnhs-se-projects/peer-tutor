import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'User Role Management',
};

export default async function Page() {
  await requireRole('admin');

  return (
    <Placeholder
      title="User Role Management"
      phase={5}
      description="Every user with their role, and a form to add a person by email."
    />
  );
}
