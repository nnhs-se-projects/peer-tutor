'use client';

import { useSearchParams } from 'next/navigation';
import { authenticate } from '@/app/lib/actions/auth';

// Why a sign-in came back to /login. AccessDenied is the signIn callback in auth.ts
// refusing an account that isn't a District 203 one.
function errorMessage(error: string | null): string | null {
  if (!error) return null;
  if (error === 'AccessDenied') return 'Please sign in with your District 203 Google account.';
  return "Sign-in didn't work. Please try again.";
}

// The journal's sign-in form, in the legacy login card's style: one Google button.
export default function LoginForm() {
  const searchParams = useSearchParams();
  // NextAuth only follows a callbackUrl on this site, so a crafted link can't send anyone
  // elsewhere after sign-in.
  const callbackUrl = searchParams.get('callbackUrl') || '/';
  const message = errorMessage(searchParams.get('error'));

  return (
    <form action={authenticate} className="flex w-full flex-col items-center space-y-6">
      <input type="hidden" name="redirectTo" value={callbackUrl} />
      <div className="flex w-full justify-center rounded-lg bg-gray-50 px-6 py-8 shadow-inner">
        <button className="flex items-center gap-3 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm transition-colors hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500">
          <GoogleLogo />
          Sign in with Google
        </button>
      </div>
      <div aria-live="polite" className="w-full">
        {message && (
          <p className="w-full rounded-md bg-red-600 p-3 text-center text-sm text-white">{message}</p>
        )}
      </div>
    </form>
  );
}

function GoogleLogo() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
