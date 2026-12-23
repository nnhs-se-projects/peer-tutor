# Porting Peer Tutoring to Next.js

## Why

Software engineering students first work through the lessons in
[se-ec-journal-app-next](https://github.com/NNHSComputerScience/se-ec-journal-app-next)
(Next.js App Router, TypeScript, Tailwind, NextAuth, MongoDB). Some of them then build
new features for this peer tutoring app. This port rebuilds the app on that same stack,
file layout and set of patterns. Students who finish the lessons should be able to open
this repo, recognize how it works, and spend their time on features instead of learning
a second architecture (the current Express + EJS + Mongoose app).

The school store is being ported the same way (`nnhs-se-projects/school-store`,
`docs/next-port/`). Where the two apps need the same thing, the docs and the code do it
the same way.

## Status

Planning is done (2026-12-21). The port has not started.

| Phase | PR | Status |
| --- | --- | --- |
| 0. Scaffold the Next.js app, move Express to `legacy/` | | not started |
| 1. Data layer, seed route, migration script | | not started |
| 2. Auth, roles, View As, layout and navbar | | not started |
| 3. Students and tutors: leaderboard, find a tutor, requests, sessions, expertise, my attendance | | not started |
| 4. Leads: take attendance, notifications, admin attendance | | not started |
| 5. Teachers and admins: tables, tutors, user roles, admin home | | not started |
| 6. EC2 cutover and cleanup | | not started |

The details for each phase are in [phases.md](phases.md).

## Timeline

- The legacy app stays in production on `main` for the spring 2027 semester, which
  starts 2027-01-05. Leads keep taking attendance in it, and tutors keep logging
  sessions in it.
- Claude ports the app on the `next-port` branch, phases 0–5. Ideally they are all merged
  before the new student team starts.
- The new team builds features on `next-port`.
- The teacher decides when to cut over, based on the new team's progress. At cutover
  (phase 6), the migration script copies the live data into the new app's database one
  last time, and `next-port` merges into `main`.

Because the legacy app keeps collecting data until cutover, **the migration script can
be run any number of times**. Each run rebuilds the target database from the current
legacy data. See [data-model.md](data-model.md#migration-script-scriptsmigrate-from-legacyts).

## Decisions

| Topic | Decision |
| --- | --- |
| Who does the port | Claude, one phase per PR. Each PR goes into a long-lived `next-port` branch and the teacher reviews it. Students' feature branches also start from `next-port` and their PRs go into it. `next-port` merges into `main` at cutover (phase 6). |
| Legacy changes during the port | Fixes to the live app (for example, a new teacher in `courses.json`) still go to `main`. After each one, merge `main` into `next-port`: git follows the move into `legacy/`. Then make the same change in the new app in that same PR. |
| Stack | The journal app's versions: `next` 16.2, `react` 19.2, TypeScript 5, Tailwind 4, `next-auth` 5 beta (Google), the `mongodb` 7 native driver, `zod` 3, `clsx`, `@heroicons/react`, `use-debounce`. Two packages are added: `nodemailer` (email) and `exceljs` (spreadsheet export, loaded only when someone exports). `tsx` is a dev dependency for running scripts. |
| Database access | The native `mongodb` driver, written in the journal app's style (typed collections, `fetchX()` functions, `toX()` converters). **No Mongoose.** This is the same choice and the same reasons as the school store: Mongoose would be a second data-access style for students to learn, and its documents can't be passed to client components without `.lean()` and conversion. |
| Existing data | Kept. The new schema is cleaner: a `users` collection holds every role, attendance links tutors by `_id`, every calendar date follows one rule, and days missed and session counts are computed from the records instead of kept as counters. A migration script copies the legacy database into a **new** database and never writes to the legacy one, so rollback is always possible. See [data-model.md](data-model.md). |
| Scope | The same features as today, plus fixes for the known problems listed in [route-map.md](route-map.md#known-problems-fixed-by-the-port). The new schema needs three small additions: admins can edit any tutor, including marking them inactive; admins can add a person by email with a role (teachers used to be added in Atlas); and admins can start a new semester for days missed (this replaces `purge-attendance.js`). Direct requests to a specific tutor are removed: today's UI disables them, and nothing creates them. |
| Roles | `student`, `tutor`, `lead`, `teacher`, `admin` and `developer`, with the same hierarchy as today. `developer` stays, and only a developer can grant it. Super developers are removed. No role is granted by an email address in code. **View As** is kept. See [architecture.md](architecture.md#roles-and-view-as). |
| UI | **Today's look is kept:** the orange navbar, the blue patterned background, the peer-tutoring logo, emoji nav links, the leaderboard podium and the footer credits. It is rebuilt with Tailwind 4 classes and `@theme` tokens: no Tailwind CDN script, no `styles.css`, no per-page `<style>` blocks. |
| Tables | **Every current table feature is kept:** sort by column, search within a column, and export to `.txt` and `.xlsx`. One shared client component, `DataTable`, does this for all of them. |
| New tutors | For now, admins add tutors in the app (Add Tutor), as today. The CSV import scripts are not ported. A CSV upload page for admins is planned as a feature for the new team. |
| Tests | No automated tests, to match the lessons. Each phase ends with a manual acceptance checklist in [phases.md](phases.md). |
| Hosting | AWS EC2, on the same server as the school store. The app runs as a pm2 app (fork mode, 1 instance) behind the existing nginx. `peertutordev.nnhsse.org` is production. The legacy app runs under pm2 as `peerTutorDev` on port 8082; the new app takes over that port at cutover. MongoDB Atlas holds the production database, and each developer has their own development database of placeholder data (see [Answers from the teacher](#answers-from-the-teacher-2026-12-22)). |
| Email in development | Email is written to the console unless `EMAIL_MODE=send`. Development databases hold placeholder people with `@example.com` addresses, and a real-data rehearsal still never emails real tutors or students. |

## How to use these docs

1. [architecture.md](architecture.md): read this first. It covers the target folder
   layout, the conventions, which journal lesson each pattern comes from, and the few
   patterns that go beyond the lessons (roles and View As, the shared table, the
   attendance form, computed counts, email).
2. [route-map.md](route-map.md): every Express route, EJS view and browser script, and
   what replaces it, plus the list of known problems the port fixes.
3. [data-model.md](data-model.md): the collections, TypeScript types, indexes, the date
   and counting rules, and the migration script spec.
4. [phases.md](phases.md): the order of work, the tasks and files in each phase, and the
   "done when" checklists.

### Workflow for each phase

1. Branch from `next-port` as `port/phase-N-short-name`.
2. Before writing code, read the relevant guide in `node_modules/next/dist/docs/`
   (as the journal app's `AGENTS.md` says, Next 16 differs from older versions).
3. Build the phase. Port behavior from the matching files in `legacy/`.
4. `npm run lint` and `npm run build` must pass.
5. Work through the phase's acceptance checklist against the **development** database.
   Run the legacy app side by side when comparing behavior.
6. Open a PR into `next-port` that links the checklist, then update the status table
   above.

### Feature work by the new team (before cutover)

- Branch from `next-port` (`feature/short-name`) and open the PR into `next-port`.
- Read [architecture.md](architecture.md), especially
  [How to add a feature](architecture.md#how-to-add-a-feature-for-students).
- Work against your own development database (`peer-tutor-dev-<name>` in `MONGODB_URI`
  in `.env.local`), filled with placeholder data by visiting `/seed`. Never production.
- If a feature changes the shape of stored data, either give the new field a default in
  the `toX()` converter or update `scripts/migrate-from-legacy.ts`. The final migration
  at cutover rebuilds the database from legacy data, so a field that only your development
  database has will be missing in production unless one of those two handles it.
- Never change files in `legacy/`.

Candidate first features (from the teacher and from what the port leaves out):
- An admin page that uploads the semester's tutor CSV, replacing the legacy
  `import-tutors.js` and `import-from-csv.js` scripts.
- Requesting a specific tutor from "Find a tutor" (direct requests, disabled today).
- A "My requests" list so students can see whether a tutor has claimed their request.

## Answers from the teacher (2026-12-22)

- **Google OAuth client:** a **new** web client for the Next.js app, separate from the
  Google Identity Services client the legacy app uses, so nothing done to it can break
  live sign-in. The teacher creates it before phase 2. Type: Web application. Authorized
  redirect URIs: `http://localhost:3000/api/auth/callback/google` and
  `https://peertutordev.nnhsse.org/api/auth/callback/google` (no JavaScript origins
  needed). Its ID and secret go in `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` (shared via
  Trello). The legacy client is deleted at cleanup.
- **The legacy database** is `test`, the default database on the peer-tutor Atlas cluster.
- **Development data is placeholder data.** Every developer (each student, and Claude)
  uses their **own** database, `peer-tutor-dev-<name>`, filled by `/seed`, so one
  person's `/seed` never wipes another's test data. Real data never goes into a
  development database.
- **Only the teacher runs the migration against live data.** Claude builds and tests the
  script against a legacy-shaped fixture (`scripts/make-legacy-fixture.ts`, see
  [data-model.md](data-model.md#testing-the-script-the-legacy-fixture)). The teacher
  runs the dry run against `test`, and the real-data rehearsals into
  `peer-tutor-rehearsal`. The report identifies records by `_id` and leaves out names
  and emails, so it can be shared in a PR.
- **Database names:** `peer-tutor` (production, created at cutover),
  `peer-tutor-rehearsal` (the teacher's real-data rehearsals), `peer-tutor-dev-<name>`
  (one per developer), and `peer-tutor-legacy-fixture` (for testing the migration).
- **The semester start date** for the final migration is chosen at cutover, which depends
  on the new team's progress. Days missed count from this date: if `purge-attendance.js`
  was last run on 2027-01-05, use 2027-01-05.
- **The staff exclusion is dropped.** The one account in `AUTO_TEACHER_ROLE_EXCLUSIONS`
  gets the normal teacher role, like every other staff account.
- **The legacy app on EC2** runs under pm2 as `peerTutorDev` on port 8082. The new app
  runs as `peer-tutor` on port 8082 after cutover, so nginx needn't change.

## Open questions for the teacher

- **Development credentials.** Students and Claude need a `MONGODB_URI`, but the current
  credentials can also read `test`, which holds real student names, ID numbers, emails
  and attendance. The recommendation: a separate free Atlas cluster for development, or
  at least a database user on this cluster with access only to the development and
  fixture databases. Keep the current credentials for the server and the teacher.
- **EC2 checks before cutover** (phase 6): the Node version (Next 16 needs 20.9 or newer),
  free memory for `next build`, and how the server's checkout is updated today.
- **Trello stories.** Once the port lands, rewrite the open stories in terms of the new
  architecture (pages, actions, data functions).
