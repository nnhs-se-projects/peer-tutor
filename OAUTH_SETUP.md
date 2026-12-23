# Google sign-in setup

The app signs people in with Google through NextAuth (Auth.js). Only District 203 accounts
(`@naperville203.org` and `@stu.naperville203.org`) can sign in; `auth.ts` refuses every
other account. The Express app's own sign-in setup is in `legacy/OAUTH_SETUP.md`.

## What a developer needs

Three settings in `.env.local` at the repo root (git ignores it). The teacher shares the
Google ones through Trello; never commit them.

```
AUTH_GOOGLE_ID=<the client ID>.apps.googleusercontent.com
AUTH_GOOGLE_SECRET=<the client secret>
# Any random string, used to sign the login cookie. Generate it with:  npx auth secret
AUTH_SECRET=
```

`npx auth secret` writes `AUTH_SECRET` into `.env.local` for you. Each developer (and each
server) can have their own: it only has to stay the same on one machine.

Then `npm run dev`, open `http://localhost:3000`, and sign in with your district account.
The first sign-in creates your user with the default role for your account: teacher for
staff, student for students. Ask the teacher for a higher role.

## The Google OAuth client (the teacher, once)

In the [Google Cloud console](https://console.cloud.google.com/), **APIs & Services**,
**Credentials**, **Create credentials**, **OAuth client ID**:

- Application type: **Web application**.
- Authorized JavaScript origins: none are needed.
- Authorized redirect URIs: all three, exactly as written (no trailing slash):
  - `http://localhost:3000/api/auth/callback/google` (development)
  - `https://peertutornextdev.nnhsse.org/api/auth/callback/google` (the test site)
  - `https://peertutor.nnhsse.org/api/auth/callback/google` (the live app, from cutover)

Copy the client ID and secret into Trello. If someone runs the app on another port, add
`http://localhost:<port>/api/auth/callback/google` too.

On the **OAuth consent screen**, the user type must be **Internal**, or **External** with
the publishing status **In production**. While it says Testing, only listed test users can
sign in, and students are refused.

## On the servers

The settings file on each server (see `docs/next-port/deployment.md`) also needs these,
because the app runs behind nginx:

```
AUTH_TRUST_HOST=true
AUTH_URL=https://peertutornextdev.nnhsse.org   # or https://peertutor.nnhsse.org
```

Without `AUTH_URL`, Google sends the browser back to "localhost" and sign-in fails.

## If sign-in fails

| What you see | Usually |
| --- | --- |
| Google says `redirect_uri_mismatch` | The address you used isn't one of the redirect URIs above, character for character |
| "Please sign in with your District 203 Google account." | The account isn't a district one. Use your `naperville203.org` or `stu.naperville203.org` account |
| "Sign-in didn't work. Please try again." | `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` or `AUTH_SECRET` is missing or wrong; the terminal running `npm run dev` shows the details |
| Students can't sign in, staff can | The consent screen is still in Testing |
