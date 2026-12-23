import { redirect } from 'next/navigation';
import { requireRole } from '@/app/lib/session';
import { ROLE_HOME } from '@/app/lib/roles';

// "/" sends each user to their role's home page (the View As role's while one is active).
export default async function Page() {
  const user = await requireRole('student');
  redirect(ROLE_HOME[user.role]);
}
