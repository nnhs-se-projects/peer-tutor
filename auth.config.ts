import type { NextAuthConfig } from 'next-auth';

// Pages anyone can open without signing in. Everything else needs a signed-in user:
// proxy.ts sends signed-out visitors to /login first, and brings them back afterwards.
// This is only a quick check of the session cookie: every page and action still checks
// the user's role with requireRole() in app/lib/session.ts.
const PUBLIC_PATHS = [
  '/login',
  '/seed', // development only, and refuses any database but a development one
];

export const authConfig = {
  pages: {
    signIn: '/login',
    error: '/login', // a refused sign-in comes back to /login?error=...
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      if (nextUrl.pathname === '/login') {
        // A signed-in user who opens the login page goes to their home page instead.
        return isLoggedIn ? Response.redirect(new URL('/', nextUrl)) : true;
      }
      if (PUBLIC_PATHS.includes(nextUrl.pathname)) return true;
      return isLoggedIn; // false redirects to /login?callbackUrl=...
    },
  },
  providers: [], // Add providers with an empty array for now
} satisfies NextAuthConfig;
