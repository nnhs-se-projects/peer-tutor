'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireRole, VIEW_AS_COOKIE, viewAsCookieValue } from '@/app/lib/session';
import { ROLE_HOME, ROLES } from '@/app/lib/roles';

const ViewAsSchema = z.enum(ROLES).nullable();

// See the app as a role below your own (role), or go back to your own role (null). Then go
// to that role's home page. Used with setViewAs.bind(null, role) in a form.
export async function setViewAs(role: string | null) {
  const user = await requireRole('student');
  const parsed = ViewAsSchema.safeParse(role);
  const cookieStore = await cookies();

  // Only roles below the user's own (viewAsRoles is worked out from the real role).
  if (!parsed.success || parsed.data === null || !user.viewAsRoles.includes(parsed.data)) {
    cookieStore.delete(VIEW_AS_COOKIE);
    redirect(ROLE_HOME[user.realRole]);
  }

  cookieStore.set(VIEW_AS_COOKIE, viewAsCookieValue(parsed.data, user.signedInAt), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
  redirect(ROLE_HOME[parsed.data]);
}
