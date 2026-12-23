# NNHS Peer Tutoring

Naperville North's peer tutoring app. Students find a tutor or ask for help with a class.
Tutors take requests, log their sessions and keep their expertise up to date. Tutor leads
take attendance each lunch period and remind tutors about absences. Teachers and admins see
the tutor and session tables, and admins manage tutors, roles and attendance records.

It's built with the same stack and patterns as the
[se-ec-journal-app-next](https://github.com/NNHSComputerScience/se-ec-journal-app-next)
lessons: Next.js (App Router), TypeScript, Tailwind CSS, NextAuth with Google sign-in,
MongoDB and zod. If you've finished the lessons, you already know how this app works.

> **Until the cutover**, the new app lives on the `next-port` branch, and the old Express app
> (in [`legacy/`](legacy/README.md)) still serves `peertutordev.nnhsse.org`. Work on
> `next-port`. The plan and its status are in [docs/next-port/](docs/next-port/README.md).

## Who can do what

Everyone signs in with their District 203 Google account. Each person has one role, and
each role includes the ones below it.

| Role | Who | Can |
| --- | --- | --- |
| Student | every student, by default | find a tutor, request tutoring |
| Tutor | given by an admin | everything a student can, plus take requests, log sessions, edit their expertise, see their attendance |
| Lead | given by an admin | everything a tutor can, plus take attendance, look up any tutor's attendance, send absence notices and messages |
| Teacher | every staff account, by default | everything a student can, plus the tutor and session tables |
| Admin | given by an admin | everything a lead and a teacher can, plus add, edit and delete tutors, change roles, see every request, fix attendance, start a new semester |
| Developer | given by a developer | everything an admin can, plus give the developer role |

Leads, teachers, admins and developers can use **View As** (the purple menu at the top
left) to see the app as a role below their own.

## Getting started

You need Node.js 24 (or at least 20.9), Git and VS Code.

1. **Get the code** and the packages:

   ```sh
   git clone https://github.com/nnhs-se-projects/peer-tutor.git
   cd peer-tutor
   git switch next-port
   npm install
   ```

2. **Make your settings file.** Copy `.env.example` to `.env.local` and fill it in. The
   teacher shares the values through Trello; never commit `.env.local` (git ignores it).

   - `MONGODB_URI`: the development project's connection string, **with your own database
     name** after the host: `...mongodb.net/peer-tutor-next-dev-yourname?retryWrites=true`.
     Each person has their own database, so your test data never collides with anyone
     else's. Never use the production database.
   - `AUTH_SECRET`: run `npx auth secret`, which writes one into `.env.local` for you.
   - `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`: from Trello. [OAUTH_SETUP.md](OAUTH_SETUP.md)
     explains them.
   - `EMAIL_MODE=log` (already in the example): emails are printed in the terminal instead
     of being sent.

3. **Fill your database with placeholder data and make yourself a developer**, replacing
   the email with your own district address:

   ```sh
   npx tsx scripts/seed.ts --developer you@stu.naperville203.org
   ```

   It loads 15 made-up tutors, sessions, requests and attendance (everyone has an
   `@example.com` address, so nothing can email a real person). Run it again whenever you
   want to start over. It only touches databases whose names start with
   `peer-tutor-next-dev`, so it can't wipe anything real.

4. **Run the app:**

   ```sh
   npm run dev
   ```

   Open http://localhost:3000 and sign in with your district Google account. As a
   developer you can open every page, and use View As to try the others.

If something goes wrong, `npx tsx scripts/check-production.ts` checks your settings and
database connection without printing any secrets.

## Building a feature

1. **Start from `next-port`:** `git switch next-port && git pull`, then
   `git switch -c feature/short-name`.
2. **Read [architecture.md](docs/next-port/architecture.md)** first, especially
   [How to add a feature](docs/next-port/architecture.md#how-to-add-a-feature-for-students).
   It walks through adding a field from the database to the screen, and lists the
   conventions: where reads go (`app/lib/data/`), where writes go (`app/lib/actions/`), and
   how every page and action checks the user's role with `requireRole()`.
3. **Check your work:** `npm run lint` and `npm run build` must pass. Then try the feature
   as every role that can reach it (View As makes this quick).
4. **Open a pull request into `next-port`.** GitHub builds it (the **Build** check), and it
   can't be merged until that passes. Describe what you changed and how you tested it.

Some rules:

- Never change anything in `legacy/`. It's the old app, kept for reference.
- Use placeholder data only. Real student data never goes into a development database.
- If your feature changes what's stored, either give the new field a default in the
  `toX()` converter or update `scripts/migrate-from-legacy.ts`: the final migration
  rebuilds the database from the legacy data.

Ideas for first features are in the [port plan](docs/next-port/README.md#feature-work-by-the-new-team-before-cutover).

## Where things are

| Path | What's there |
| --- | --- |
| `app/(app)/` | every signed-in page, grouped by role: `student/`, `tutor/`, `lead/`, `teacher/`, `admin/`, plus `tutors/`, `sessions/` and `leaderboard/` |
| `app/login/` | the sign-in page |
| `app/lib/data/` | every read from MongoDB (`fetchX()` functions) |
| `app/lib/actions/` | every write (server actions) |
| `app/lib/` | roles, the course catalog, dates, attendance weights, email, the database types |
| `app/ui/` | the components, one folder per area |
| `scripts/` | `seed.ts`, `check-production.ts`, and the migration from the legacy app (the teacher runs it) |
| `docs/next-port/` | the plan: [architecture](docs/next-port/architecture.md), [data model](docs/next-port/data-model.md), [deployment](docs/next-port/deployment.md) |

## Credits

Designed by Maksim Fedorovskiy, Om Bhide, James Wu, and Ethan Qin (MOJE), 2026, and Mika
Chang, Izel Diaz, Rakshita Ruparel, and Jackie Yang, 2025. Rebuilt on Next.js for the
2026–27 software engineering team.
