// NextAuth's catch-all route handler. It backs every /api/auth/* endpoint,
// including the OAuth callback (/api/auth/callback/google) that Google
// redirects to after the user consents.
import { handlers } from '@/auth';

export const { GET, POST } = handlers;
