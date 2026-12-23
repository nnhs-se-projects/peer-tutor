'use server';

import { cookies } from 'next/headers';
import { signIn, signOut } from '@/auth';
import { VIEW_AS_COOKIE } from '@/app/lib/session';

// Where to go after signing in: the page the user started on. proxy.ts passes it as a full
// address (callbackUrl=http://localhost:3000/admin/attendance), so keep only its path,
// query and hash. That also means a crafted link can only lead to a page on this site.
function safeRedirect(value: FormDataEntryValue | null): string {
  if (typeof value !== 'string' || !value) return '/';
  try {
    const url = new URL(value, 'http://localhost');
    const path = `${url.pathname}${url.search}${url.hash}`;
    return path.startsWith('/') && !path.startsWith('//') ? path : '/';
  } catch {
    return '/';
  }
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
