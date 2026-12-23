'use server';

import { cookies } from 'next/headers';
import { signIn, signOut } from '@/auth';
import { VIEW_AS_COOKIE } from '@/app/lib/session';

// Only paths on this site, so a crafted link can't send someone elsewhere after sign-in.
function safeRedirect(value: FormDataEntryValue | null): string {
  const path = typeof value === 'string' ? value : '';
  return path.startsWith('/') && !path.startsWith('//') ? path : '/';
}

export async function authenticate(formData: FormData) {
  // signIn with an OAuth provider redirects the browser to Google's consent screen; the
  // thrown redirect is expected and must not be caught.
  await signIn('google', { redirectTo: safeRedirect(formData.get('redirectTo')) });
}

export async function signOutUser() {
  // Signing out also ends View As, so the next sign-in starts in the user's own role.
  (await cookies()).delete(VIEW_AS_COOKIE);
  await signOut({ redirectTo: '/login' });
}
