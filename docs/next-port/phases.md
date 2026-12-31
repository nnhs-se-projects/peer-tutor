# Phases

Each phase is one PR from `port/phase-N-…` into `next-port`. A phase is finished when all
of these hold:

- `npm run lint` and `npm run build` pass.
- Every box in its **Done when** list has been checked by hand against the development
  database.
- The status table in [README.md](README.md#status) is updated.

When comparing behavior, run the legacy app from `legacy/` alongside.

Roles used in the checklists (View As covers most of them once phase 2 is done, but check
each phase at least once with real accounts):

- a **student** account (`@stu.naperville203.org`)
- a **tutor** and a **lead** (student accounts whose role was changed)
- a **teacher** account (`@naperville203.org`)
- an **admin**
- a **developer** (the teacher's own account)
- a **personal Gmail** account, which must be refused

Accounts can be moved between roles on the User roles page (phase 5), or directly in
Atlas before then.

---

## Phase 0 — Scaffold

**Goal:** a Next.js app at the repo root, configured exactly like the journal app, with
the Express app preserved in `legacy/` and today's look in place.

Tasks:

1. `next-port` was created from `main` with these docs. Branch from it.
2. `git mv` the Express app into `legacy/`:
   - `server.js`, `server/`, `views/`, `assets/`, `scripts/`
   - `package.json`, `package-lock.json`, `.eslintrc.json`, `.prettierrc`,
     `.prettierignore`, `OAUTH_SETUP.md`

   `cd legacy && npm install && npm start` must still run it, with `legacy/.env`, on port 8082. If it crashes on startup on Node 25 or newer, use Node 24: the school store's
   legacy app needed it, because a dependency of `google-auth-library`
   (`buffer-equal-constant-time`) uses `SlowBuffer`, which Node 25 removed.

3. Add the journal's config files at the root and adjust the names:
   - `package.json`: the same dependency versions, plus `nodemailer`,
     `@types/nodemailer`, `exceljs` and `tsx`.
   - `tsconfig.json`, `eslint.config.mjs`, `postcss.config.mjs`, `next.config.ts`,
     `.gitignore`. Merge the `.gitignore`. Ignore `legacy/node_modules`, and change
     `scripts/data/*` to `legacy/scripts/data/*` (student data must stay out of git).
   - `AGENTS.md`, plus `CLAUDE.md` containing `@AGENTS.md`. As in the school store,
     `AGENTS.md` adds a short "Peer tutoring port" section pointing to
     `docs/next-port/README.md` and saying never to change files in `legacy/`.
   - `.vscode/` (launch, settings, extensions) from the journal.
   - Replace `.github/copilot-instructions.md` with a short pointer to `AGENTS.md` and
     `docs/next-port/`.
4. Copy `legacy/assets/img/peer-tutoring-logo.png` to `public/img/` and to `app/icon.png`.
   Copy `huskieLeaderboardPic.png` to `public/img/huskie-leaderboard.png`.
5. Create the root shell:
   - `app/layout.tsx`, with the metadata template `'%s | NNHS Peer Tutoring'` and the
     patterned background.
   - `app/ui/global.css`, with Tailwind, the `@theme` tokens, the background class and
     the crown animation (see [architecture.md](architecture.md#styling)).
   - `app/ui/fonts.ts`, `app/ui/button.tsx` (from the journal), `app/ui/app-logo.tsx`.
6. Add a placeholder `page.tsx` for every page in
   [route-map.md](route-map.md#pages-get-routes-that-rendered-ejs), each a white heading
   over a white card (`app/ui/placeholder.tsx`), with buttons to its sub-pages as the
   legacy home pages have. Add `app/(app)/layout.tsx` with the logo, a static navbar that
   links to every page, and the footer, so the whole URL structure can be clicked through
   from day one:
   - `app/ui/navbar/navbar.tsx` and `nav-links.tsx` (the journal's `usePathname` pattern,
     styled like `_navbar.ejs`), and `mobile-menu.tsx` (a `<details>` menu that closes
     when a link is followed)
   - `app/ui/footer.tsx` (the legacy credits)
   - a placeholder `app/login/page.tsx` in the legacy login card style
7. Add `.env.example` (see [environment variables](#environment-variables)).
8. Add a short note at the top of `README.md`: "Port in progress — see docs/next-port/".
9. Copy `app-workflow/build.yml` from the `server-admin` repo to
   `.github/workflows/build.yml`, with its branch line changed to `branches: [next-port]`
   (see [deployment.md](deployment.md#builds-on-github)). After this PR merges, the
   teacher makes the Build check required for `next-port` in the repo's branch rules.

Done when:

- [x] `npm install && npm run dev` serves `http://localhost:3000`, and every placeholder
      page in the route map loads from the navbar.
- [x] Side by side with the legacy app, the background, logo, navbar colors and footer
      look the same. (The login page was compared side by side. Legacy pages with the
      navbar need a sign-in, so the navbar was compared against `_navbar.ejs`.)
- [x] `npm run lint` and `npm run build` pass.
- [x] The legacy app still starts from `legacy/` on port 8082 (on Node 24).
- [x] `package.json` versions match se-ec-journal-app-next.
- [x] The PR shows a green Build check, and after the merge the Releases page has a
      `build-N` release (`build-4`: N counts every run of the workflow, pull requests
      included).

## Phase 1 — Data layer, seed, migration

**Goal:** typed access to every collection, a development seed, and a migration that
Claude has tested on a legacy-shaped fixture and the teacher has rehearsed on the live
legacy data. Claude never reads the live database.

Tasks:

1. Write the database plumbing in `app/lib/`:
   - `mongodb.ts`, copied from the journal.
   - `db.ts`: the document types, `getXCollection()` getters, `toObjectId()` and
     `ensureIndexes()`.
   - `definitions.ts`: the UI types.
2. Add the shared lists and pure helpers:
   - `roles.ts`: `Role`, `ROLE_INCLUDES`, `hasRole()`, `viewAsRolesFor()`, `ROLE_HOME`,
     `ROLE_LABELS`, `ALLOWED_EMAIL_DOMAINS`, `defaultRoleForEmail()`.
   - `courses.ts`: `COURSES` from `legacy/server/model/courses.json`, `ALL_CLASSES`,
     `GRADES`, `LUNCH_PERIODS`, `WEEKDAYS`, `SESSION_PERIODS`, `normalizeClassName()`.
   - `attendance.ts`, `dates.ts`, `utils.ts`.
3. Write the reads that the migration's verification and later phases need first, in
   `app/lib/data/`:
   - `tutors.ts` (`fetchTutorByEmail`, `fetchActiveTutors`)
   - `sessions.ts` (`fetchSessionCounts`)
   - `attendance.ts` (`fetchDaysMissed`)
   - `settings.ts` (`fetchSemesterStart`)
   - `leaderboard.ts` (`fetchLeaderboard`)
4. Add the seed (see [data-model.md](data-model.md#seed-data-seed)):
   - `app/lib/placeholder-data.ts`
   - `app/lib/seed.ts`: `seedDatabase()`, which refuses any database that isn't a
     development or test site database
   - `app/seed/route.ts`, which returns 403 in production and otherwise calls
     `seedDatabase()`
   - `scripts/seed.ts` (`--developer <email>`), for the test site, where `/seed` is off
   - `scripts/load-env.ts`, copied from the school store: scripts read
     `.env.production.local` on a server and `.env.local` on a laptop
5. Write `scripts/migrate-from-legacy.ts` to the spec in
   [data-model.md](data-model.md#migration-script-scriptsmigrate-from-legacyts).
6. Write `scripts/make-legacy-fixture.ts` to the spec in
   [data-model.md](data-model.md#testing-the-script-the-legacy-fixture), and test the
   migration with it (Claude):
   1. Build `peer-tutor-legacy-fixture`. The script prints what the legacy app would
      show for it: each tutor's total sessions and days missed, and a few dates as the
      legacy pages format them.
   2. Migrate the fixture into `peer-tutor-next-dev-migrated` and check that every quirk
      in the fixture came out as the conversion rules say and that the printed numbers
      match.
7. Rehearse on the live data (the teacher):
   1. `npx tsx scripts/migrate-from-legacy.ts --from test --to peer-tutor-rehearsal --semester-start <date> --developer <your district email> --dry-run`.
      The script only reads `--from`, so the live database is safe.
   2. Share the report in the phase 1 PR (it has `_id`s and counts, no names). Decide
      each anomaly with Claude: fix the rule, fix the legacy data, or accept it.
   3. Run it for real into `peer-tutor-rehearsal`, and check the result with the new app
      pointed at that database.

Done when:

- [x] `/seed` on an empty database returns counts. Running it again gives the same result.
- [x] With `MONGODB_URI` naming `test`, `peer-tutor` or no database at all, `/seed` and
      `scripts/seed.ts` refuse and change nothing.
- [x] `npx tsx scripts/seed.ts --developer <email>` gives the same counts as `/seed`, and
      gives that email the developer role. (Signing in with it is checked in phase 2.)
- [x] On the fixture (Claude): every quirk the fixture contains is converted by its rule
      and appears in the report, and the verification reports 0 mismatches.
- [x] The teacher's `--dry-run` report on the live data has been reviewed, and every
      anomaly has a decision.
- [x] After the teacher's real run into `peer-tutor-rehearsal`:
  - [x] the document counts match the report
  - [x] the verification reports 0 mismatches
  - [x] the teacher has checked a few of the listed days-missed changes against their own
        sheet, and agrees the records are right
  - [x] the leaderboard's top 15 (from `fetchLeaderboard`) matches the legacy home page
  - [x] three spot-checked sessions, requests and attendance records show the same dates
        as in the legacy app
- [x] Running the migration again without `--force` refuses to overwrite. With `--force`
      it gives the same counts. (Checked on the fixture.)
- [x] The legacy database's document counts are unchanged. (Checked on the fixture; the
      script never writes to `--from`.)

## Phase 2 — Auth, roles, View As, navbar

**Goal:** Google sign-in for district accounts, per-request roles, View As, and the real
navbar.

Before starting: the teacher creates the new Google OAuth client, with all three redirect
URIs (see [README.md](README.md#answers-from-the-teacher-2026-12-22)), and shares its ID
and secret.

Tasks:

1. Add the auth files:
   - `auth.config.ts`: `authorized()` requires sign-in for every page except `/login`,
     and sends a signed-in user who opens `/login` to `/`.
   - `auth.ts`: the Google provider and a `signIn` callback that refuses unverified
     emails, accounts without the `hd` claim, and domains not in
     `ALLOWED_EMAIL_DOMAINS` (exact match), then upserts the `users` document with
     `$setOnInsert: { role: defaultRoleForEmail(email) }`.
   - `proxy.ts`, `app/api/auth/[...nextauth]/route.ts`.
   - `app/login/page.tsx` and `app/ui/login-form.tsx`: the journal's form in the legacy
     card style. It shows the refusal message for `?error=`.
   - `actions/auth.ts`: `authenticate()` (from the journal) and `signOutUser()`.
2. Add role lookups:
   - `app/lib/data/users.ts`: `fetchUserByEmail`.
   - `app/lib/session.ts`: `getCurrentUser()` (wrapped in React `cache()`; reads the
     `viewAs` cookie) and `requireRole(...roles)`.
   - `app/lib/actions/view-as.ts`: `setViewAs(role | null)`.
3. Make the navbar (static since phase 0) role-aware:
   - `(app)/layout.tsx` passes the current user to the navbar.
   - `nav-links.tsx` shows each role's links in the legacy order, with the legacy emoji,
     and marks the active one.
   - `view-as-menu.tsx`: "View As" / "Viewing as Tutor", the roles below the user's own,
     and "Back to Admin".
   - Sign out as a form. A `<details>` mobile menu.
4. `(app)/page.tsx` redirects to `ROLE_HOME[user.role]`. Add `access-denied/page.tsx`,
   including the View As message for `?reason=view-as`.
5. Put `requireRole()` with the right roles in every placeholder page now (see the Role
   column in [route-map.md](route-map.md#pages-get-routes-that-rendered-ejs)), so the
   gating is in place before the pages are built.
6. Rewrite `OAUTH_SETUP.md` for NextAuth: the client secret, the redirect URIs, and
   `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` and `AUTH_SECRET`.
7. Write `scripts/check-production.ts`, as in the school store: it checks the settings,
   the database connection and the database name without printing secrets, and exits
   with code 1 if something needs fixing. `EMAIL_USER` and `EMAIL_PASSWORD` are required
   only when `EMAIL_MODE=send`. It warns when the database is `test` (the legacy one).
8. After the merge, the teacher sets up the test site
   ([deployment.md](deployment.md#set-up-the-test-site-end-of-phase-2)), with Claude's
   help.

Done when:
Claude checked the role logic with test session cookies (minted for placeholder users with a
throwaway secret) before the Google OAuth client existed; the teacher checked everything that
needs a real Google sign-in.

- [x] Signed out: every page redirects to `/login`, and returns to that page after sign-in.
- [x] A personal Gmail account is refused with the District 203 message.
- [x] A student lands on `/student` and sees only Student Home. `/tutor`, `/tutors` and
      `/admin` show Access denied.
- [x] Tutor, lead, teacher, admin and developer accounts each land on their home page and
      see the same links as in the legacy navbar. (Developer wasn't tried separately: it
      has the admin's links and home page.)
- [x] An account with no `users` document yet gets its domain's default role (student or
      teacher).
- [x] Change an account's role in Atlas, then reload **without signing out**: the links
      change.
- [x] View As: an admin views as a tutor, and the navbar and pages match a tutor's. In
      that mode, `/admin/users` says "You can't do that in View As". "Back to Admin"
      restores everything. A teacher's menu offers only Student. Tutors and students have
      no menu. (Choosing a role was submitted as a real form; "Back to Admin" is the same
      action with no role, and wasn't submitted separately.)
- [x] Sign out returns to `/login`, and signing back in doesn't restore View As.
- [ ] The test site at `https://peertutornextdev.nnhsse.org` passes the checks at the end
      of its setup, including a merge reaching it by itself.
- [x] A `users` document is created on the first sign-in (`teacher` for a staff account,
      `student` for a student) and isn't duplicated on the second.

## Phase 3 — Students and tutors

**Goal:** everything students and tutors do, plus the email those flows send.

Tasks:

1. Write `app/lib/email.ts`: the transporter, `EMAIL_MODE`, `sendRequestClaimed`.
2. Build the leaderboard: the podium (top 3, crown on first place, the huskie picture)
   and the top-15 table, with a skeleton in `loading.tsx`.
3. Build the student page:
   - **Find a tutor:** the subject → class selects set `?subject=&class=`, and the page
     lists the active tutors for that class (name, grade, lunch, days). The disabled
     "Request Session" button isn't ported.
   - **Request tutoring:** `request-form.tsx` with `useActionState`. The fields: first
     and last name, student ID and grade (optional), subject → class, topic, preferred
     date (not in the past, in Chicago time), lunch period, notes. The `createRequest`
     action takes the email from the session.
4. Build the tutor page:
   - The legacy buttons: Session Form, Expertise Form, Tutor Attendance.
   - **My requests:** the requests this tutor has claimed (`accepted`), each with a "Log
     this session" link to `/tutor/sessions/new?request=<id>`.
   - **General request board:** pending requests for the tutor's classes whose date
     hasn't passed, newest first, inside `<Suspense>`.
   - `claim-request-form.tsx`: "Take request" with an optional message to the student
     (in a `<details>`, replacing `prompt()`), bound to `claimRequest(requestId)`. It
     uses a conditional update, sends the email in `after()`, and returns "This request
     is no longer available" if someone else got there first.
5. Build the session form (`/tutor/sessions/new`):
   - The tutor's name and student ID, read-only.
   - A request select of the tutor's claimed requests. Choosing one (or arriving with
     `?request=`) fills in the tutee as "Last, First", the department and class, the date,
     the period (`4` → `4th`) and the work accomplished, as `tutorForm.js` does.
   - Department → class and teacher selects, period, focus, work accomplished, makeup.
   - The `logSession` action: in one transaction, it inserts the session and, if a
     request was chosen, changes that request from `accepted` to `completed` (only this
     tutor's request). Then it redirects to the leaderboard, as legacy does.
6. Build the expertise form (`/tutor/expertise`), `expertise-form.tsx` and
   `class-picker.tsx`: name, student ID (first save only), grade, new or returning, lunch
   period, days (2 or 3), and classes (search, then check). The `saveMyExpertise` action
   creates the tutor record on the first save (the student ID must be unused) and updates
   it after that. It never changes email, student ID, Active or the session count.
7. Build the tutor's attendance page (`/tutor/attendance`): name, days missed, total
   sessions and the session history (date, department, student, period). Leads and up
   get a student ID box (`?studentId=`) to look anyone up; for tutors, asking for someone
   else shows "You can only view your own attendance."

Done when (Claude ran the ticked ones in headless Chrome against placeholder data, in its
own `peer-tutor-next-dev-claude` database).

The three comparisons with legacy need the same data in both apps. Refresh
`peer-tutor-rehearsal` (the migration with `--force`), run the new app against it (`npm run
dev` with `MONGODB_URI` naming `peer-tutor-rehearsal` on the production cluster), and
compare it side by side with the legacy app. Days missed differ only for the tutors the
migration report lists.

- [x] The leaderboard shows the same 15 tutors, in the same order, with the same session
      counts as the legacy home page, and looks the same.
- [x] Find a tutor lists the same tutors as legacy for three classes, and never an
      inactive tutor. (Inactive tutors are left out in the placeholder data; the comparison
      needs the rehearsal data.)
- [x] As a student, submit a request for tomorrow. A request dated yesterday is refused
      with a message under the date field. A class that isn't in the subject is refused.
- [x] As a tutor whose classes include that class, the request is on the board; a tutor
      without the class doesn't see it. Claim it with a message: the console
      (`EMAIL_MODE=log`) shows the student's email, and the request moves to My requests.
      A second tutor claiming it from an old page gets "no longer available".
- [x] Log the session from the request. The form is filled in, the session appears in the
      tutor's history and on the leaderboard count, and the request becomes `completed`.
- [x] Log a session without a request, as a makeup.
- [x] A new tutor (role set to tutor in Atlas, no tutor record) fills in the expertise
      form. A record is created, and the second save updates it. Using another tutor's
      student ID is refused.
- [x] A tutor's attendance page shows the same total sessions as legacy, and the same days
      missed except for the tutors the migration report lists. A tutor can't look up
      someone else; a lead can. (The lookup rules are checked; the numbers need the
      rehearsal data.)
- [x] As a student, the `claimRequest` and `logSession` actions are refused, even when
      called by replaying the request with the browser dev tools.

## Phase 4 — Leads and attendance

**Goal:** everything leads do, and the admin side of attendance.

Tasks:

1. Build the lead home: the legacy buttons (Attendance Tracker, Send Notification Email),
   and "✅ Attendance saved for Period N" when arriving with `?saved=N`.
2. Build the take-attendance page (`/lead/attendance`) and `attendance-form.tsx` to the
   description in [architecture.md](architecture.md#the-attendance-form). Port every
   behavior of `attendance.js`: the default lunch, the A/T/P toggles, the makeup table and
   its name search, future makeups, the submit rule and hint, the confirm dialog, the
   unsaved-changes warning, pre-selecting today's saved marks, and `.txt`/`.xlsx` export
   (through `data-table/export.ts`).
3. Write the `saveAttendance` action (see
   [data-model.md](data-model.md#attendance)). The date comes from the server, and names
   and emails come from the tutor records.
4. Build the notifications page (`/lead/notifications`):
   - **Absence notices:** a threshold select (`?min=`, default 2+, as the legacy page
     had). A table of the active tutors whose days missed are at or above it, each with a Notify button bound to
     `sendAbsenceNotices([tutorId])`, plus "Notify all" (`sendAbsenceNoticesAbove`, with
     a confirm). Results show which emails were sent and which failed.
   - **Message tutors:** `message-form.tsx`. Filter the tutors by name, lunch period and
     class, pick any number of them, write a subject and message, and send with
     `sendTutorMessage` (Bcc). Recipients must be tutor emails.
5. Build the admin attendance page (`/admin/attendance`):
   - A date and lunch period (`?date=&lunch=`, default today) and the saved record's
     entries, each with a status select (`record-editor.tsx`). Save Changes calls
     `updateAttendanceStatuses(attendanceId, changes)`, which updates each changed entry
     by its `_id`.
   - "There is no data for that selected date and lunch period" when there's no record.
   - `semester-form.tsx`: the current semester start, and "Start a new semester" (a date
     and a confirm) calling `startNewSemester`.
6. Add `email.ts`'s `sendAbsenceNotice` and `sendTutorMessage`.

Done when (Claude ran these in headless Chrome against placeholder data in its own
`peer-tutor-next-dev-claude` database, on a Wednesday, with `EMAIL_MODE=log`):

- [x] On a day with tutors scheduled, the lead sees exactly the tutors scheduled today in
      their lunch period. Submit stays disabled, with the hint naming who's left, until
      every one is marked.
- [x] Mark one absent, one tardy and the rest present, add a makeup and a future makeup,
      confirm, and land on the lead home with the saved message. Reloading the page shows
      the marks. Days missed change by +1, +0.5 and −1 on the tutor table (phase 5) or the
      tutor's attendance page.
- [x] Save the same lunch period again with one mark changed: there is still one record,
      and days missed reflect only the new marks.
- [x] Two windows submit the same lunch period at once: one record, correct counts.
- [x] The export of the attendance table opens in Excel and Google Sheets. (Both files
      download, and the `.xlsx` reads back with exceljs, with its two sheets; opening them in
      Excel and Sheets needs the teacher.)
- [x] Admin: open yesterday's record, change a status, and save. Days missed update.
- [x] Start a new semester today: every tutor's days missed becomes 0, and today's marks
      count again once saved. Earlier records are still visible on the admin page.
- [x] Absence notices: the threshold filters the list; Notify and Notify all log one email
      per tutor. A message to three tutors logs one email with three Bcc addresses. Adding
      a non-tutor address by replaying the request is refused.
- [x] As a tutor, the lead pages and `saveAttendance` are refused; as a lead, the admin
      attendance page and `updateAttendanceStatuses` are refused.

## Phase 5 — Teachers and admins

**Goal:** the tables, tutor management, user roles, and the remaining home pages.

Tasks:

1. Use `app/ui/data-table/data-table.tsx` and `export.ts` (built in phase 4 for the
   attendance table) for every table here.
2. Build the tutor table (`/tutors`): Tutor Name, Grade, Tutor ID, Email, Classes, Days,
   Lunch, Total Sessions, Absences, with the same sortable and searchable columns as
   `tutorTable.ejs`. Admins also see "➕ Add Tutor" and, per row, Edit and Delete (with a
   confirm).
3. Build `tutors/create` and `tutors/[id]/edit` from `expertise-form.tsx` with the admin
   fields (email, student ID, Active, sessions before the site). Write `createTutor`,
   `updateTutor` and `deleteTutor`, with the role changes in
   [data-model.md](data-model.md#users). Creating a tutor whose student ID or email is
   taken is refused with a link to that tutor's edit page; legacy quietly updated the
   existing tutor instead. The email must be a district address when it's set or changed
   (an unchanged one is kept, so the placeholder tutors can still be edited).
4. Build the session table (`/sessions`): Timestamp (the session date), Tutee Name, Tutor
   Name, Session Period, Specific Teacher, Department, Specific Class, Focus of Session,
   Assignment, Makeup, newest first. Focus of Session shows the label the session form
   offers ("Writing enhancement or paper edit"), where legacy showed the stored code
   (`WritingEnhancements`); the stored value is unchanged.
5. Build the admin requests page (`/admin/requests`): status tabs (All, Pending, Accepted,
   Declined, Completed) as links that set `?status=`, and a `DataTable` with Tutor Name,
   Tutee Name, Subject, Class, Day (Preferred Date), Status, Notes.
6. Build the User roles page (`/admin/users`): a `DataTable` of every user (name, email,
   role, tutor status, last sign-in) with a role select in each row (`changeRole`), and
   `add-user-form.tsx` (`addUser`). The developer option appears only for someone acting
   as a developer; developers' rows are read-only for everyone else.
7. Build the teacher home (the legacy buttons to the tutor and session tables) and the
   admin home (the 10 most recent sessions).
8. Add `error.tsx` to `tutors/`, `sessions/`, `admin/requests/` and `admin/users/`.

Done when (Claude ran these in headless Chrome against placeholder data in its own
`peer-tutor-next-dev-claude` database; the comparisons with legacy need the teacher and the
rehearsal data, as in phase 3):

- [ ] Tutor table: the same rows and numbers as legacy. Sorting by Total Sessions and
      Absences sorts numerically. Searching the Classes column filters the rows. Both
      exports open in Excel and Google Sheets, contain only the visible rows, and leave
      out the Actions column. (Checked except the comparison with legacy and opening the
      files in Excel and Sheets: the totals match the sessions in the database, sorting
      is numeric, the Classes search filters, and both exports hold only the visible rows,
      without Actions.)
- [x] As a teacher, the table has no Add, Edit or Delete. As an admin, add a tutor with a
      district email: they appear in the table, and on their first sign-in they're a
      tutor. Adding someone with a taken student ID is refused.
- [x] Edit a tutor: uncheck Active. They disappear from the attendance page and Find a
      tutor, and on their next page load they're a student. Check it again: they're a
      tutor.
- [x] Delete a tutor: they leave the tutor table and the leaderboard, while their sessions
      still show their name on the session table.
- [x] Session table and requests page: the same rows as legacy, the status tabs filter,
      and both exports work. (Checked except the comparison with legacy: every session
      is listed, each tab shows the right count, and the exports download.)
- [x] User roles: an admin makes a student a lead, and the change applies on that
      person's next page load. An admin can't see the developer option or change a
      developer. A developer can do both. Nobody can change their own role. Add a teacher
      by email, then sign in as them: they have that role.
- [x] As a teacher, every admin page and admin action is refused.

## Phase 6 — Cutover and cleanup

**Goal:** the Next.js app serves leads and tutors at `peertutor.nnhsse.org` on `se-prod`,
on the migrated data, and the legacy code is gone. **When:** the teacher decides, based
on the new team's progress.

The commands are in part 3 of `server-admin`'s [peer-tutor-move.md](https://github.com/NNHSComputerScience/server-admin/blob/main/docs/peer-tutor-move.md), and what
they rely on here is in [deployment.md](deployment.md#cutover-phase-6). In outline:

1. **Days before:** a DNS record and a `server-admin` config for `peertutor.nnhsse.org`,
   then a rehearsal on `se-prod` against a fresh real-data copy in
   `peer-tutor-rehearsal`, working through the checklists of phases 3–5. Choose the
   `--semester-start` date.
2. **Cutover day, after school:** merge `next-port` into `main` (the build workflow
   switches back to `main`). Stop `peer-tutor-legacy` and back up `test`. Install the
   merge's build on `se-prod`, migrate from `test` into `peer-tutor`, switch the settings
   to `peer-tutor` with `EMAIL_MODE=send`, smoke test, and announce the new address.
3. **Rollback:** stop `peer-tutor` and start `peer-tutor-legacy` again on `se-prod`.

Cleanup (after about two weeks without problems):

1. On `se-prod` and in `server-admin`, remove `peer-tutor-legacy` (see
   [deployment.md](deployment.md#cleanup-about-two-weeks-later)).
2. Delete `legacy/`, `scripts/make-legacy-fixture.ts` and the old `.env` keys
   (`MONGO_URI`, `SESSION_SECRET`, `GOOGLE_CLIENT_ID`, `EMAIL_SENDER`). Delete the legacy
   Google client, and the `peer-tutor-rehearsal` and `peer-tutor-legacy-fixture`
   databases.
3. Update the student `README.md` (written before cutover, for the new team): drop the
   "Until the cutover" note, have students branch from `main` instead of `next-port`, add
   the test site's address, and delete `legacy/README.md` with `legacy/`.
4. Move `docs/next-port/architecture.md` and `deployment.md` to `docs/`. Mark the rest of
   `docs/next-port/` as historical.
5. Write a full `.github/copilot-instructions.md` (or remove it in favor of `AGENTS.md`).
6. Rewrite the open Trello stories against the new structure.

Done when:

- [ ] Production has run on the new app for two weeks, with attendance taken every school
      day and at least one request claimed and logged.
- [ ] A merge into `main` reached the test site by itself, and the teacher installed that
      build on `se-prod` with `deploy peer-tutor build-N`.
- [ ] `main` contains no Express code. `npm run lint` and `npm run build` pass on `main`.
- [ ] A student who has finished the journal lessons can follow the README to a running
      local copy without help.

---

## Environment variables

`.env.example` (phase 0). Development uses `.env.local`. On the servers, the settings
file in [deployment.md](deployment.md#the-settings-file) becomes `.env.production.local`.

```
# MongoDB Atlas, the development project. Always include your own database name,
# e.g. .../peer-tutor-next-dev-jsmith?retryWrites=true (with no name, the driver uses test)
MONGODB_URI=
# Only for scripts/migrate-from-legacy.ts, if the legacy database is on another cluster
# LEGACY_MONGODB_URI=

# NextAuth (generate AUTH_SECRET with: npx auth secret)
AUTH_SECRET=
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=
# Servers only (behind nginx):
# AUTH_TRUST_HOST=true
# AUTH_URL=https://peertutornextdev.nnhsse.org

# Email (Gmail account + 16-character app password)
EMAIL_USER=
EMAIL_PASSWORD=
# log = print emails to the console (default outside production); send = really send
EMAIL_MODE=log
```

As today, secrets are shared through Trello and never committed.
