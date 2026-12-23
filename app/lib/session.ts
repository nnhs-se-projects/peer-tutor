// Who is signed in, and what they are allowed to do.
// Every protected page and every server action calls requireRole(). Hiding a link is not
// security: actions can be called without the UI. See "Roles and View As" in
// docs/next-port/architecture.md.
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { fetchUserByEmail } from '@/app/lib/data/users';
import { defaultRoleForEmail, hasRole, Role, viewAsRolesFor } from '@/app/lib/roles';

// The httpOnly cookie that holds the View As role, as "<role>:<when the login started>". It
// counts only during the login it was chosen in, so signing in again (after Logout, an
// expired session, or another person signing in on the same browser) always starts in
// the user's own role. It needs no signature: it is only used while it names a role below
// the user's real role, so the most it can do is lower access.
export const VIEW_AS_COOKIE = 'viewAs';

export function viewAsCookieValue(role: Role, signedInAt: number): string {
  return `${role}:${signedInAt}`;
}

export type CurrentUser = {
  email: string;
  name: string;
  realRole: Role; // from the users collection
  role: Role; // the one every check uses: the View As role while one is active
  viewAsRoles: Role[]; // the roles this user may view the app as
  signedInAt: number; // when this login started (ties View As to it)
};

// The signed-in user and their role, or null when nobody is signed in. The role is looked
// up on every request (not kept in the session cookie), so a role change applies on the
// next page load. cache() makes the lookup happen once per request however many
// components ask.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth();
  const email = session?.user?.email?.toLowerCase();
  if (!email) return null;

  // The sign-in creates the user; if the document is gone since (a database was reset),
  // fall back to the default role until the next sign-in creates it again.
  const user = await fetchUserByEmail(email);
  const realRole = user?.role ?? defaultRoleForEmail(email);
  const viewAsRoles = viewAsRolesFor(realRole);
  const signedInAt = session?.signedInAt ?? 0;
  const viewAs = (await cookies()).get(VIEW_AS_COOKIE)?.value;
  const role = viewAsRoles.find((r) => viewAs === viewAsCookieValue(r, signedInAt)) ?? realRole;

  return {
    email,
    name: user?.name ?? session?.user?.name ?? email,
    realRole,
    role,
    viewAsRoles,
    signedInAt,
  };
});

// Call at the top of every protected page and action, with the roles that may use it
// (e.g. requireRole('lead', 'teacher')). Returns the user, or redirects: to /login when
// nobody is signed in, and to /access-denied when the role doesn't include any of them.
export async function requireRole(...roles: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (!hasRole(user.role, ...roles)) {
    // When the user's own role would have been enough, it's View As that's in the way.
    redirect(hasRole(user.realRole, ...roles) ? '/access-denied?reason=view-as' : '/access-denied');
  }
  return user;
}
