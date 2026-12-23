import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import { authConfig } from './auth.config';
import { getUsersCollection } from '@/app/lib/db';
import { defaultRoleForEmail, isAllowedEmail } from '@/app/lib/roles';

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Google({
      // Always show Google's account chooser, so someone signed in to a personal Gmail
      // account in the same browser can pick their district account.
      authorization: { params: { prompt: 'select_account' } },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    // Runs after Google tells us who the user is. Returning false refuses the sign-in and
    // sends the user back to /login?error=AccessDenied.
    async signIn({ profile }) {
      const email = profile?.email?.trim().toLowerCase();
      // Only district Google accounts: Google has verified the address, the account
      // belongs to a Google Workspace (the hd claim), and its domain is exactly one of
      // ours (a suffix match would accept look-alikes such as notstu.naperville203.org).
      if (!email || !profile?.email_verified || !profile.hd || !isAllowedEmail(email)) {
        return false;
      }
      try {
        // Create the user the first time they sign in, with the default role for their
        // domain. After that only admins change the role, on the User roles page.
        const users = await getUsersCollection();
        const now = new Date();
        await users.updateOne(
          { email },
          {
            $set: { name: profile.name ?? email, googleId: profile.sub ?? null, lastSignInAt: now },
            $setOnInsert: { role: defaultRoleForEmail(email), createdAt: now },
          },
          { upsert: true },
        );
        return true;
      } catch (error) {
        console.error('Database Error:', error);
        return false;
      }
    },
  },
});
