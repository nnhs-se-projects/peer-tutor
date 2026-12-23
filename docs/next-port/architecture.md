# Target architecture

**Guiding rule: if the journal app does something a certain way, the peer tutoring app
does it the same way.** Every deviation is listed under
[Beyond the lessons](#beyond-the-lessons), with the reason for it. Where the school
store port already solved the same problem (roles looked up per request, email,
migration), this app solves it the same way.

## Stack

| Concern | Tool | Same as journal app? |
| --- | --- | --- |
| Framework | Next.js 16 App Router (`next dev`, `next build`, `next start`) | yes |
| Language | TypeScript (strict), `@/*` path alias | yes |
| Styling | Tailwind CSS 4, `clsx`, `@heroicons/react` | yes |
| Fonts | `next/font` (Inter; Tailwind's default sans look, which the legacy pages use) | yes |
| Auth | NextAuth v5 with the Google provider, JWT sessions, `proxy.ts` | yes, plus roles and View As |
| Database | MongoDB Atlas through the native `mongodb` driver | yes |
| Validation | `zod` in server actions, `useActionState` in forms | yes |
| Search debounce | `use-debounce` | yes |
| Email | `nodemailer` with Gmail SMTP | new |
| Spreadsheet export | `exceljs`, imported dynamically in the browser | new (legacy loaded it from a CDN) |
| Scripts | `tsx` (dev dependency) for `scripts/*.ts` | new |
| Lint | `eslint` 9 with `eslint-config-next` | yes |

Removed with the Express app: `express`, `express-session`, `connect-mongo`, `ejs`,
`ejs-lint`, `mongoose`, `mongodb` 5 (replaced by 7), `google-auth-library`, `dotenv`
(Next loads `.env.local` itself), `nodemon`, `prettier` and `eslint-config-prettier`
(the journal formats with the Prettier VS Code extension and has no config file), plus
the Tailwind CDN script and the `exceljs` CDN script.

## Folder layout

```
app/
  layout.tsx                    root layout: font, global.css, metadata title template,
                                the blue patterned background
  icon.png                      browser-tab icon (the peer-tutoring logo)
  login/page.tsx                the legacy login card ("Huskie Peer Tutoring / NNHS LOGIN")
  (app)/                        every signed-in page; its layout has the logo, navbar and footer
    layout.tsx
    page.tsx                    redirects to the user's home page (ROLE_HOME in roles.ts)
    leaderboard/page.tsx        podium + top 15 (+ loading.tsx)
    access-denied/page.tsx
    student/page.tsx            Find a tutor (?subject=&class=) + Request tutoring form
    tutor/page.tsx              My requests (claimed) + General request board
    tutor/sessions/new/page.tsx Log a session (?request=<id> fills it in from a claimed request)
    tutor/expertise/page.tsx    the tutor's own expertise form
    tutor/attendance/page.tsx   days missed + session history (?studentId= lets leads look anyone up)
    lead/page.tsx               lead home (shows "Attendance saved" after ?saved=)
    lead/attendance/page.tsx    take attendance (?lunch=)
    lead/notifications/page.tsx absence notices (?min=) + message tutors
    teacher/page.tsx            teacher home
    tutors/page.tsx             tutor table (+ loading.tsx, error.tsx)
    tutors/create/page.tsx      admin: add a tutor
    tutors/[id]/edit/page.tsx   admin: edit a tutor (+ not-found.tsx)
    sessions/page.tsx           session table (+ loading.tsx, error.tsx)
    admin/page.tsx              admin home: recent sessions
    admin/users/page.tsx        user roles (+ error.tsx)
    admin/requests/page.tsx     all tutoring requests (?status=) (+ error.tsx)
    admin/attendance/page.tsx   fix a saved attendance record (?date=&lunch=), start a new semester
  api/
    auth/[...nextauth]/route.ts
  seed/route.ts                 development only: loads placeholder data (calls seedDatabase())
  lib/
    mongodb.ts                  MongoClient singleton (copied from the journal)
    db.ts                       document types, typed collection getters, toObjectId(), ensureIndexes()
    definitions.ts              the types the UI uses (serializable: string ids, ISO dates)
    roles.ts                    Role, ROLE_INCLUDES, hasRole(), viewAsRolesFor(), ROLE_HOME, ROLE_LABELS,
                                ALLOWED_EMAIL_DOMAINS, defaultRoleForEmail() (no server code, so client
                                components can use it)
    session.ts                  getCurrentUser(), requireRole(), VIEW_AS_COOKIE
    courses.ts                  COURSES (subject -> classes + teachers), ALL_CLASSES, GRADES, LUNCH_PERIODS,
                                WEEKDAYS, SESSION_PERIODS, normalizeClassName() (like the journal's
                                competencies.ts)
    attendance.ts               ATTENDANCE_STATUSES, STATUS_WEIGHTS, statusWeight() (no server code)
    dates.ts                    SCHOOL_TIME_ZONE, parseDateOnly, formatDateOnly, todayInSchoolZone,
                                weekdayInSchoolZone
    utils.ts                    formatDateToLocal (from the journal), fullName, lastFirst
    email.ts                    transporter, EMAIL_MODE, send functions
    placeholder-data.ts         data for /seed
    seed.ts                     seedDatabase(): refuses any database that isn't a development or test
                                site one (used by /seed and scripts/seed.ts)
    data/                       reads, one file per area: users.ts, tutors.ts, sessions.ts, requests.ts,
                                attendance.ts, settings.ts, leaderboard.ts
    actions/                    writes ('use server'), one file per area: auth.ts, view-as.ts, requests.ts,
                                sessions.ts, tutors.ts, attendance.ts, notifications.ts, users.ts
  ui/
    global.css  fonts.ts  button.tsx  app-logo.tsx (the logo image)  login-form.tsx  footer.tsx
    skeletons.tsx  confirm-dialog.tsx (a yes/no <dialog>)  placeholder.tsx (for pages not built yet; deleted in phase 5)
    form-styles.ts (shared input, label and card classes)  field-errors.tsx (FieldErrors, FormMessage)
    navbar/        navbar.tsx, nav-links.tsx, view-as-menu.tsx, menu-details.tsx (the <details>
                   dropdown), links.ts (each role's links; no 'use client', so server code can use it)
    data-table/    data-table.tsx, export.ts
    leaderboard/   podium.tsx, leaderboard-table.tsx
    student/       find-tutor-form.tsx, tutor-results.tsx, request-form.tsx, subject-class-select.tsx
    tutor/         request-card.tsx, claim-request-form.tsx, session-form.tsx, attendance-summary.tsx
    tutors/        expertise-form.tsx, class-picker.tsx, buttons.tsx
    attendance/    attendance-form.tsx, makeup-table.tsx, record-editor.tsx, semester-form.tsx
    notifications/ absence-table.tsx, notify-button.tsx, message-form.tsx
    requests/      status-tabs.tsx
    users/         role-select.tsx, add-user-form.tsx
auth.config.ts  auth.ts  proxy.ts  next.config.ts  eslint.config.mjs  tsconfig.json  postcss.config.mjs
OAUTH_SETUP.md                  the Google OAuth client and the sign-in settings
public/img/                     peer-tutoring-logo.png, huskie-leaderboard.png (from legacy assets/img)
scripts/                        migrate-from-legacy.ts, make-legacy-fixture.ts (for testing the migration;
                                deleted after cutover), seed.ts (placeholder data on the test site),
                                check-production.ts (checks a server's settings), load-env.ts
.github/workflows/build.yml     builds every PR as a check, and publishes every merge for the servers
legacy/                         the Express app, kept for reference until phase 6
```

**Where this differs from the journal:**
- The journal has a single `data.ts` and a single `actions.ts`. This app has about
  seven areas, so both become folders with one file per area, as in the school store.
  Inside each file, the pattern is exactly the journal's.
- The journal's pages live under `/dashboard` with a sidenav. This app keeps its own
  look: a top navbar, and pages grouped by role (`/student`, `/tutor`, `/lead`,
  `/teacher`, `/admin`) plus the shared tables (`/tutors`, `/sessions`). The `(app)`
  route group gives every signed-in page the same layout without adding a URL segment,
  the same way the journal's `(overview)` group works.

## Lesson → pattern → where it shows up

Lesson numbers follow the "finish lesson N" commits in se-ec-journal-app-next.

| Lesson | Pattern | Journal example | Peer tutoring use |
| --- | --- | --- | --- |
| 2 CSS styling | Tailwind, `global.css`, `clsx` | `app/ui/global.css` | All styling. Colors, the background pattern and the leaderboard crown animation are theme tokens and classes in `global.css` (see [Styling](#styling)). |
| 3 Fonts and images | `next/font`, `next/image` | `app/ui/fonts.ts`, `app/page.tsx` | The logo and the leaderboard huskie picture in `public/img`. |
| 4 Layouts and pages | File-based routing, nested layouts | `app/dashboard/layout.tsx` | `app/layout.tsx` (background) and `(app)/layout.tsx` (logo, navbar, footer). |
| 5 Navigation | `Link`, `usePathname` active links | `app/ui/dashboard/nav-links.tsx` | The navbar: links filtered by role, the active link highlighted as `currentPage` did in EJS. |
| 6 Database setup | `mongodb.ts`, `/seed` route | `app/lib/mongodb.ts`, `app/seed/route.ts` | The same, plus a migration script for the real data. |
| 7 Fetching data | async server components that call data functions | `app/lib/data.ts` | `app/lib/data/*.ts`. These replace every `fetch('/api/...')` call in the legacy browser scripts. |
| 8 Static vs dynamic rendering | Dynamic rendering | — | Every page reads the session, so every page is dynamic. Nothing special is needed. |
| 9 Streaming | `loading.tsx`, `<Suspense>`, skeletons, route groups | `app/dashboard/(overview)/` | The leaderboard, the tutor and session tables, the request board. `(app)` is a route group. |
| 10 Search and pagination | URL `searchParams` | `app/dashboard/entries/page.tsx` | Find a tutor (`?subject=&class=`), absence threshold (`?min=`), attendance lookups (`?date=&lunch=`, `?studentId=`), request status tabs (`?status=`). Search *inside* a table is client-side (see [DataTable](#the-shared-datatable)). |
| 11 Mutating data | Server actions, `revalidatePath`, `redirect`, `.bind(null, id)` | `app/lib/actions.ts`, `app/ui/entries/buttons.tsx` | Every write: requests, claims, sessions, expertise, tutors, attendance, notifications, roles, View As. |
| 12 Handling errors | try/catch, `error.tsx`, `notFound()` + `not-found.tsx` | `app/dashboard/entries/error.tsx` | Each table section; a missing tutor or request. |
| 13 Accessibility | zod field errors + `useActionState`, `aria-describedby`, `aria-live` | `app/ui/entries/create-form.tsx` | Every form. Messages in the page replace the legacy `alert()` and `prompt()` calls; only destructive buttons (delete a tutor, notify all, start a new semester) keep a confirm step. |
| 14 Authentication | NextAuth + Google, `auth.config.ts`, `proxy.ts` | `auth.ts`, `proxy.ts` | The same, plus roles and View As (see below). |
| 15 Metadata | `metadata` export, title template | `app/layout.tsx` | Every page. Template `'%s | NNHS Peer Tutoring'`. |

**Do not copy these from the journal:** the artificial 3-second delay in
`fetchPostFrequency`, the `console.log('Searching...')` in `search.tsx`, the `/query`
route, or the `authorized()` callback's redirect to `/dashboard` (here a signed-in user
who opens `/login` goes to `/`, which sends them to their home page).

## Conventions

### Server and client components

- Components are server components by default. Add `'use client'` only when a
  component needs browser state or events. In this app that means:
  - the active nav link and the View As menu
  - the `DataTable` (sort, column search, export)
  - the dependent subject → class (→ teacher) selects in Find a tutor, the request form
    and the session form
  - the class picker on the expertise form (search, then check classes)
  - the attendance form and the admin attendance editor
  - the tutor picker on the message form
  - the yes/no confirm before a destructive or final action (`confirm-dialog.tsx`)
  - forms that use `useActionState`
- Show or hide content with plain HTML where possible: `<details>`/`<summary>` for the
  mobile menu and the optional "message for the student" when claiming a request.

### Reading data (`app/lib/data/*.ts`)

- Only files in `app/lib/data/` read from MongoDB. Pages and server components call the
  `fetchX()` functions in them.
- Each function wraps its work in `try/catch`. It logs with
  `console.error('Database Error:', error)` and throws `new Error('Failed to fetch …')`,
  exactly as the journal does.
- Functions return the **UI types** from `definitions.ts`, built by a `toX(doc)`
  converter: `ObjectId` becomes a string and `Date` an ISO string. Raw documents never
  reach a component.
- Typed collection getters live in `app/lib/db.ts`, e.g. `getTutorsCollection()` returns
  `Collection<TutorDocument>`. This is the journal's `getEntriesCollection()`, one per
  collection.
- Ids from a URL or a form go through `toObjectId(id)` in `db.ts`. It returns `null` for
  a malformed id, so the fetch function returns `null` and the page calls `notFound()`.
- Lookups are exact. Emails are stored lowercased and class names are stored exactly as
  they appear in `courses.ts` (the migration normalizes old records), so the legacy
  case-insensitive regular expressions (`exactMatch`) are not needed.

### Writing data (`app/lib/actions/*.ts`)

Each file starts with `'use server'`. Every action follows the same five steps:

1. **Authorize:** `const user = await requireRole('tutor')` (or whichever roles may do
   it). Identity always comes from `user`, never from the form. To act on the signed-in
   tutor's own record, use `fetchTutorByEmail(user.email)`.
2. **Validate:** a zod `safeParse` of the `FormData` and any bound arguments. Option
   values (subjects, classes, lunch periods, days, statuses, roles) are checked against
   the lists in `courses.ts`, `attendance.ts` and `roles.ts`. On failure, return
   `{ errors, message }` (the journal's `State` type).
3. **Write:** run the database change in `try/catch`. On failure, return
   `{ message: 'Database Error: …' }`. When two people could change the same record at
   once, use a conditional update (e.g. claim a request only while `status: 'pending'`).
   When one action makes several writes that must all happen, use a transaction (logging
   a session that completes a request).
4. **Refresh:** call `revalidatePath()` for every page that shows the changed data.
5. **Navigate:** call `redirect()` only when the user should land on a different page.
   It goes outside the `try`, as in the journal.

Forms use `useActionState(action, initialState)` and show field errors under each input
with `aria-describedby`. React resets a form after its action runs, so an action that
returns errors also returns `values: formValues(formData)` (from `definitions.ts`), and the
form uses them as its `defaultValue`s: nobody has to retype a whole form because of one
mistake. Filters that only change what a page shows (Find a tutor, the attendance lookup)
are GET forms from `next/form`, so the choice lands in the URL (`?subject=&class=`). Row buttons (claim, delete, notify) use `action.bind(null, id)`
inside a small `<form>`, like the journal's `DeleteEntry`. Two client components, the
attendance form and the admin attendance editor, call their action directly with a typed
argument instead of `FormData` (see [The attendance form](#the-attendance-form)); they
still validate with zod.

### Builds happen on GitHub

GitHub builds the app for the servers (see [deployment.md](deployment.md#builds-on-github)),
with a placeholder `MONGODB_URI` and no database. So **nothing may read the database
while the app is being built**:
- Every page under `(app)` is rendered per request already, because its layout reads the
  session. A page outside `(app)` that reads data must call `await connection()` (from
  `next/server`) before it does.
- Never connect at the top level of a module. `mongodb.ts` (from the journal) only
  creates the client; data functions connect when they run.

`npm run build` on a laptop can't catch a mistake here, because the laptop has a real
database. The Build check on your PR runs without one, so it does.

### Dates

There is **one rule for calendar dates** (session date, preferred date, attendance date,
semester start, future absence date): they are stored as a `Date` at **12:00 UTC** of
that day, and always formatted in UTC. Legacy attendance was stored at midnight Central
Standard Time instead; the migration converts it.

- `parseDateOnly('2027-01-12')` turns a form's `YYYY-MM-DD` into that `Date`, and returns
  `null` for anything that isn't a real date.
- `formatDateOnly(date, options)` formats it in UTC, so it never shifts back a day.
- "Today" and "this weekday" are always worked out in the school's time zone,
  `America/Chicago` (`todayInSchoolZone()`, `weekdayInSchoolZone()`), never from the
  server's clock settings. The servers do set `TZ=America/Chicago`, but only so log
  timestamps read naturally.

All of this lives in `app/lib/dates.ts`, a TypeScript port of `server/utils/dates.js`.

### Styling

- Today's look is kept; only the way it's written changes. The tokens in
  `app/ui/global.css` (Tailwind 4 `@theme`) come from the legacy CSS:
  - `tutor-orange` `#ff8800` (table headers, accents, today's date); the navbar itself
    stays Tailwind's `orange-500`, and the View As button stays `purple-700`
  - `tutor-orange-dark` `#e65100` (the login card)
  - `tutor-blue` `#0d47a1` and `tutor-navy` `#000b24` (the background gradient and the
    leaderboard names)
  - `tutor-sky` `#1976d2` (the session and attendance table headers and buttons)
  - `tutor-green` `#2e7d32` (the spreadsheet export and Add Tutor buttons)
- The legacy app loaded Tailwind 3 from a CDN, and Tailwind 4's palette is slightly
  brighter. So `@theme` keeps the Tailwind 3 values of the shades legacy pages use most:
  `orange-500` (the navbar), `blue-500` and `blue-600` (most buttons), and `purple-700`
  and `purple-800` (View As). The journal overrides its blues the same way.
- The patterned background (the gradient plus the orange dot and line patterns from
  `_header.ejs`) is two classes in `global.css`, applied by the root layout:
  `tutor-background` on the body and `tutor-background-lines` on the fixed layer over
  it. The white "card" panels are plain Tailwind classes (`rounded-lg bg-white/95 p-6
  shadow-lg`), and page headings are white over the background, as in legacy pages.
- The leaderboard crown's bounce becomes a `@keyframes` entry in `@theme`, the way the
  journal defines `shimmer`.
- File names are kebab-case (`expertise-form.tsx`) and components are PascalCase. Read
  functions are named `fetchX`; actions are verbs (`claimRequest`, `saveAttendance`).

## Beyond the lessons

The journal doesn't cover these patterns, but this app needs them. Each is kept small and
confined to one place, so students can use it without having to understand all of it.

### Roles and View As

| Role | Who | Can |
| --- | --- | --- |
| `student` | any district account by default (`@stu.naperville203.org`) | find tutors, request tutoring |
| `tutor` | set by an admin, or by adding the person as a tutor | log sessions, edit their own expertise, claim requests, see their own attendance |
| `lead` | set by an admin | everything a tutor can, plus take attendance, look up any tutor's attendance, send notifications |
| `teacher` | the default for staff accounts (`@naperville203.org`) | everything a student can, plus the tutor and session tables |
| `admin` | set by an admin | everything a lead and a teacher can, plus fix past attendance, add, edit and delete tutors, change roles, see all requests, start a new semester |
| `developer` | set by a developer | everything an admin can; only developers can give someone the developer role or change a developer's role |

- **The hierarchy is not a straight line.** A teacher is not a tutor, and a lead is not
  a teacher. So `roles.ts` keeps the legacy `ROLE_HIERARCHY` as `ROLE_INCLUDES`
  (`lead: ['lead', 'tutor', 'student']`, and so on). `hasRole(role, required)` checks
  it, and `requireRole('lead', 'teacher')` admits anyone whose role includes either.
- **Only district accounts can sign in**, as today. The NextAuth `signIn` callback in
  `auth.ts` refuses an account unless Google has verified its email, the account is
  managed by a Google Workspace (the `hd` claim is present), and its domain is exactly
  `naperville203.org` or `stu.naperville203.org`. A refused sign-in returns to
  `/login?error=…`, which shows "Please sign in with your District 203 Google account."
- **Every role lives in the `users` collection.** On the first sign-in, the `signIn`
  callback creates the user with the default role for their domain (`teacher` for staff,
  `student` for students). After that, only admins change it (User roles page), or the
  tutor actions do (see [data-model.md](data-model.md#users)). No email address appears
  in the code.
- **The role is looked up per request, not stored in the JWT.** `getCurrentUser()` in
  `app/lib/session.ts` calls `auth()` and then `fetchUserByEmail()`, wrapped in React
  `cache()` so this happens once per request. Role changes take effect on the next page
  load. Legacy re-checked once a minute.
- **`requireRole(...roles)`** redirects to `/login` when the user is signed out, and to
  `/access-denied` when the role is too low. Every protected page **and every action**
  calls it. Pages that every signed-in user may see call `requireRole('student')`,
  because every role includes student.
- **Layouts don't check access.** Next's authentication guide warns that layouts don't
  re-render on every navigation. `(app)/layout.tsx` only calls `getCurrentUser()` to
  choose which navbar links to show; each page calls `requireRole()`.
- **Hiding a link is not security.** The Next.js data-security guide
  (`node_modules/next/dist/docs/01-app/02-guides/data-security.md`) explains that actions
  can be called without the UI.
- `forbidden()` and `unauthorized()` are still experimental in Next 16, so we don't use
  them.

**View As** lets leads, teachers, admins and developers see the app as a role below
their own (tutors and students don't get the menu). It works as it does today:

- `viewAsRolesFor(realRole)` in `roles.ts` lists the roles below the user's own, so it
  can only go down the hierarchy. Teachers can view as students but not as tutors or
  leads.
- The chosen role is kept in an httpOnly cookie, `viewAs`. The `setViewAs(role)` action
  in `actions/view-as.ts` sets or clears it (cookies can only be set in actions and route
  handlers), then redirects to that role's home page. Signing out clears it, and the
  cookie also records when the login started (`signedInAt`, set by the `jwt` callback in
  `auth.ts`): it only counts during that login, so a new sign-in always starts in the
  user's own role, however the last session ended.
- `getCurrentUser()` returns `realRole`, `role` and `viewAsRoles`. **`role` is the one
  every check uses**: it's the View As role while that is still in `viewAsRolesFor(realRole)`,
  and otherwise the real role. Because the real role is read from the database on every
  request, losing a role can never leave its access behind, and the cookie needs no
  signature: the most it can do is lower the user's access.
- When the real role would have been allowed but the View As role isn't, `requireRole()`
  redirects to `/access-denied?reason=view-as`, which says "You can't do that in View As"
  and offers the way back.
- View As changes the role, not the account. Anything submitted during View As is saved
  under the user's own email.
- Changing a developer's role also requires the user to be acting as a developer (not in
  View As), as legacy required for super developers.

### The shared `DataTable`

The tutor table, session table, all-requests table, user roles table and the main
attendance table all keep today's features. Instead of the legacy `tableTools.js` and
`tableExport.js` working on HTML, there is one client component:

```tsx
<DataTable
  columns={[
    { key: 'name', header: 'Tutor Name', sortable: true, searchable: true },
    { key: 'grade', header: 'Tutor Grade', sortable: true, searchable: true, numeric: true },
    { key: 'actions', header: 'Actions', export: false },
  ]}
  rows={rows}             // plain serializable objects built by the page
  exportName="tutors"     // tutors-export-<timestamp>.txt / .xlsx
  sheetName="Tutors"
/>
```

- The page fetches the rows on the server and passes them as props. Sorting (↑↓) and the
  per-column search (🔍) work on those rows in the browser, as today. A cell can carry a
  separate `sortValue` (e.g. an ISO date behind a formatted one).
- A row may include server-rendered React elements for its action cells (a delete form,
  a role select). React elements can be passed from a server component to a client
  component; functions can't.
- Export writes the rows currently visible, in their current order, without the columns
  marked `export: false`. `.txt` is a tab-separated text file. For `.xlsx`, `export.ts`
  calls `await import('exceljs')` on click, so the library isn't loaded until someone
  exports, and it styles the sheet as `tableExport.js` does (bold header, column widths).
- A client parent (the attendance form) can also pass a `rowFilter` function.
- No pagination: today every table shows all of its rows. If the session table grows too
  large, switching it to the journal's server-side search and pagination (lesson 10) is
  a good student feature.

### The attendance form

Taking attendance is the most interactive page in the app. It stays one client component,
`app/ui/attendance/attendance-form.tsx`, that does what `assets/js/attendance.js` does:

- A lunch period select, which opens on the lead's own lunch period.
- The tutors scheduled today in that lunch period, each with Absent / Tardy / Present
  toggles; clicking the selected one clears it. Marks already saved today are pre-selected.
- A makeup table listing tutors in that lunch period who aren't scheduled today, with
  makeup buttons and the "future makeup" checkbox and date. It shows tutors with days
  missed above 0, or anyone matching the name search.
- Submit is enabled only once every scheduled tutor is marked (or a makeup is selected on
  a day with nobody scheduled). A hint names the unmarked tutors. A confirm dialog appears
  before saving, and the browser warns about unsaved marks when leaving the page.

The page (a server component) passes it the tutors, their days missed, today's weekday
and today's saved marks. On confirm, it calls
`saveAttendance({ lunchPeriod, entries })` directly. That action:
- authorizes with `requireRole('lead')` and validates with zod
- uses today's date from the server (`todayInSchoolZone()`), never one from the browser
- builds each entry's name and email from the tutor records
- replaces the record for that day and lunch period with one atomic upsert
- redirects to `/lead?saved=<lunch>`

Because days missed are computed from the records ([below](#computed-days-missed-and-session-counts)),
saving or editing attendance no longer has to adjust any counters.

### Computed days missed and session counts

Legacy kept two running counters on each tutor, `attendance` (days missed) and
`sessionHistory` (an array of session ids). It needed three scripts to repair them. The
port computes both:

- **Days missed** = the sum of status weights (absent +1, tardy +0.5, makeup −1, present
  0, from `attendance.ts`) over the tutor's attendance entries dated on or after the
  **semester start**. The records are the only source, so the number always adds up
  from the entries a lead or admin can see; to change it, fix the day's record.
  `fetchDaysMissed()` in `data/attendance.ts` does it in one aggregation for all tutors.
- **The semester start** is a date stored in the `settings` collection. On the admin
  attendance page, "Start a new semester" sets it. That replaces `purge-attendance.js`. The old records stay, so nothing is lost.
- **Total sessions** = the number of `tutoringSessions` with the tutor's `_id`, plus
  `pastSessionCount` (sessions from before the site, which an admin can edit on the tutor
  form). `fetchSessionCounts()` in `data/sessions.ts` does it in one aggregation.

### Email (`app/lib/email.ts`)

- There is one nodemailer Gmail transporter. It reads `EMAIL_USER` and `EMAIL_PASSWORD`
  (legacy also accepted `EMAIL_SENDER` and three other names; the port uses one name for
  each, the same as the school store).
- The send functions are `sendRequestClaimed` (to the student), `sendAbsenceNotice` (to
  a tutor) and `sendTutorMessage` (Bcc to the chosen tutors). Their text is the legacy
  text.
- With `EMAIL_MODE=log` (the default when `NODE_ENV !== 'production'`), messages are
  printed to the console instead of being sent.
- Claiming a request sends its email inside `after()` from `next/server`, so the tutor
  doesn't wait on Gmail. Absence notices and tutor messages are sent while the action
  runs, because the lead needs to see which ones failed.

### What we deliberately left out

- **Mongoose.** See the decision in [README.md](README.md#decisions).
- **JSON endpoints called with `fetch()` from browser scripts.** Server components and
  server actions replace all of them, including `/api/courses`: components import
  `courses.ts` directly.
- **Direct requests** (asking a specific tutor). Today the button is disabled and nothing
  creates them, so the `respond` route and the "declined" email go too. This is listed as
  a candidate student feature.
- **The CSV import scripts.** A CSV upload page is planned as a student feature.
- **Real-time updates.** If a feature needs them (say, a live request board), see the
  journal's `sse-realtime-example` branch (Server-Sent Events, no extra service).

## How to add a feature (for students)

Example: let a student say *where* they want to meet ("Library", "Learning Commons", …)
when they request tutoring, and show it to tutors on the request board.

1. **Data shape:** add `location: string` to `TutoringRequestDocument` (`app/lib/db.ts`)
   and to `TutoringRequest` (`app/lib/definitions.ts`). If the choices are fixed, add a
   `MEETING_LOCATIONS` list next to `LUNCH_PERIODS` in `courses.ts`. Update
   `toTutoringRequest()` so that old requests, which have no location, show
   `'Not specified'`. (That also covers the final migration, which copies legacy requests
   without one.)
2. **Read:** the board is already read by `fetchOpenRequestsForTutor()` in
   `app/lib/data/requests.ts`. Its converter now includes `location`, so there's nothing
   more to do.
3. **Write:** add `location` to the zod schema in `app/lib/actions/requests.ts`
   (`z.enum(MEETING_LOCATIONS)`) and to the `insertOne` in `createRequest`.
4. **UI:** add the select to `app/ui/student/request-form.tsx`, with an error message
   slot as in the journal's `create-form.tsx`. Show the location in
   `app/ui/tutor/request-card.tsx`. Add a `location` column to the admin requests table.
5. **Authorize:** if you added a new page or action, call `requireRole()` at the top with
   the roles that may use it.
6. **Check:** `npm run lint`, `npm run build`, then click through the feature as each
   role that can reach it (View As makes that quick). On GitHub, the PR's Build check
   must be green. After the merge, try the feature again on the test site,
   `https://peertutornextdev.nnhsse.org`, about five minutes after its build finishes.
