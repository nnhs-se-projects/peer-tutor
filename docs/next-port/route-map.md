# Route map: Express → Next.js

Every route, view and browser script in the Express app, and what replaces it. "Role"
lists the roles `requireRole()` admits (each role includes the ones below it; see
[architecture.md](architecture.md#roles-and-view-as)). The **Fixes** column refers to the
numbered [known problems](#known-problems-fixed-by-the-port) at the bottom of this page.

Legacy paths below are relative to `legacy/` once phase 0 has moved the Express app. All
new pages except `/login` are inside the `app/(app)/` route group, so `(app)` is left out
of the paths below.

## Pages (GET routes that rendered EJS)

| Legacy route | Legacy view + script | New page | Role | Phase | Fixes |
| --- | --- | --- | --- | --- | --- |
| `GET /auth` | `auth.ejs`, `auth.js` (Google Identity Services button) | `app/login/page.tsx` + `app/ui/login-form.tsx` (the journal's, in the legacy card style) | signed out | 0, 2 | 8 |
| (after sign-in, `auth.js` picked the home page per role) | — | `page.tsx` at `/`: redirects to `ROLE_HOME[role]` | student | 2 | |
| `GET /` (leaderboard) | `homepage.ejs` | `leaderboard/page.tsx` | student | 3 | |
| `GET /stuHome` | `stuHome.ejs`, `stuHome.js` | `student/page.tsx`: Find a tutor via `?subject=&class=`, and the request form | student | 3 | 9 |
| `GET /tutHome` | `tutHome.ejs`, `tutHome.js` | `tutor/page.tsx`: My requests (claimed, not yet logged) + the general request board | tutor | 3 | 9, 13 |
| `GET /tutorForm` | `tutorForm.ejs`, `tutorForm.js` | `tutor/sessions/new/page.tsx` (`?request=<id>` fills it in from a claimed request) | tutor | 3 | 12 |
| `GET /expertiseForm` | `expertiseForm.ejs`, `expertiseForm.js` | `tutor/expertise/page.tsx` (the signed-in tutor's own record) | tutor | 3 | |
| `GET /expertiseForm?mode=add` | the same | `tutors/create/page.tsx` | admin | 5 | 4 |
| (none: admins edited a tutor by "adding" one with the same ID) | — | `tutors/[id]/edit/page.tsx` (+ `not-found.tsx`), including Active and sessions before the site | admin | 5 | 16 |
| `GET /tutorAttendance` | `tutorAttendance.ejs`, `tutorAttendance.js` | `tutor/attendance/page.tsx`: the tutor's own record; leads and up get a `?studentId=` lookup | tutor | 3 | 2 |
| `GET /leadHome` | `leadHome.ejs`, `leadHome.js` | `lead/page.tsx` (`?saved=4` shows "Attendance saved for Period 4") | lead | 4 | |
| `GET /attendance` | `attendance.ejs`, `attendance.js` | `lead/attendance/page.tsx` + `app/ui/attendance/attendance-form.tsx` | lead | 4 | 1, 2, 3 |
| `GET /notifications` | `notifications.ejs`, `notifications.js` | `lead/notifications/page.tsx` (`?min=` threshold) | lead | 4 | 2 |
| `GET /adminAttendance` | `adminAttendance.ejs`, `adminAttendance.js` | `admin/attendance/page.tsx` (`?date=&lunch=`), plus the semester form | admin | 4 | 1, 2 |
| `GET /teachHome` | `teachHome.ejs` | `teacher/page.tsx` | teacher | 5 | |
| `GET /tutorTable` | `tutorTable.ejs`, `tutorTable.js`, `tableTools.js`, `tableExport.js` | `tutors/page.tsx` + `DataTable` | teacher | 5 | 10 |
| `GET /sessionTable` | `sessionTable.ejs`, `sessionTable.js`, `tableTools.js`, `tableExport.js` | `sessions/page.tsx` + `DataTable` | teacher | 5 | 10 |
| `GET /adminHome` | `adminHome.ejs`, `adminHome.js` | `admin/page.tsx` (recent sessions, rendered on the server) | admin | 5 | |
| `GET /admin/tutorRequests` | `adminTutorRequests.ejs`, `adminTutorRequests.js`, `tableExport.js` | `admin/requests/page.tsx`: status tabs via `?status=` + `DataTable` | admin | 5 | 10 |
| `GET /admin/users` | `adminUsers.ejs` (inline script) | `admin/users/page.tsx`: every user with a role select, and an add-a-person form | admin | 5 | 5, 6 |
| (error responses) | `error.ejs` | `error.tsx`, `not-found.tsx`, `access-denied/page.tsx`, and form-level messages from `useActionState` | — | 2–5 | |

## Writes (POST routes → server actions)

| Legacy route | New server action (`app/lib/actions/…`) | Role | Phase | Fixes |
| --- | --- | --- | --- | --- |
| `POST /auth` (Google credential) | NextAuth Google provider: `/api/auth/[...nextauth]` + `authenticate()` in `actions/auth.ts` | signed out | 2 | 5, 8 |
| `GET /auth/logout` | `signOutUser()` in `actions/auth.ts` (clears the View As cookie, then the journal's `signOut()`), as a form in the navbar | student | 2 | |
| `POST /api/view-as` | `viewAs.setViewAs(role)` | lead, teacher (any role with View As) | 2 | |
| `POST /api/tutoringRequest` | `requests.createRequest(prevState, formData)` | student | 3 | |
| `POST /api/tutor/general-requests/:id/take` | `requests.claimRequest(requestId, prevState, formData)`: a conditional update, then the email in `after()` | tutor | 3 | 13, 17 |
| `POST /api/tutor/requests/:id/respond` (accept or decline a direct request) | Removed with direct requests | — | 0 | 11 |
| `POST /submitTutorForm` | `sessions.logSession(prevState, formData)`: inserts the session and, for a linked request, completes it, in one transaction | tutor | 3 | 2, 12 |
| `POST /submitExpertiseForm` (own record) | `tutors.saveMyExpertise(prevState, formData)` | tutor | 3 | 4 |
| `POST /submitExpertiseForm` with `addingTutor` | `tutors.createTutor(prevState, formData)` (also sets the person's role to tutor) | admin | 5 | 4, 7 |
| (none) | `tutors.updateTutor(tutorId, prevState, formData)` (marking a tutor inactive also lowers their role) | admin | 5 | 16 |
| `POST /api/tutors/delete` | `tutors.deleteTutor(tutorId)` (form with confirm) | admin | 5 | |
| `POST /api/admin/users/:id/role` | `users.changeRole(userId, prevState, formData)` | admin | 5 | 5, 6 |
| (none: teachers were added in Atlas) | `users.addUser(prevState, formData)` | admin | 5 | 16 |
| `POST /attendance/logSubmission` | `attendance.saveAttendance({ lunchPeriod, entries })` | lead | 4 | 1, 2, 3 |
| `POST /attendance/bulkUpdateStatus` | `attendance.updateAttendanceStatuses(attendanceId, changes)` | admin | 4 | 2 |
| `scripts/purge-attendance.js` | `attendance.startNewSemester(prevState, formData)` | admin | 4 | 2 |
| `POST /api/notifications/absence` | `notifications.sendAbsenceNotices(tutorIds)` (one tutor per row button, or the checked tutors) | lead | 4 | 15 |
| `POST /api/notifications/absence/bulk` | `notifications.sendAbsenceNoticesAbove(prevState, formData)` (`min` from the form) | lead | 4 | 15 |
| `POST /api/notifications/send` | `notifications.sendTutorMessage(prevState, formData)` (Bcc; recipients must be tutors) | lead | 4 | 15 |

## JSON endpoints (→ data functions called by server components)

| Legacy route | Replacement (`app/lib/data/…`) | Used by | Phase |
| --- | --- | --- | --- |
| `GET /api/courses` | `import { COURSES } from '@/app/lib/courses'` | every form with subject, class or teacher | 1 |
| `GET /api/tutors?class=` | `tutors.fetchActiveTutorsForClass(className)` | `student/page.tsx` | 3 |
| `GET /api/tutor/requests` | `requests.fetchClaimedRequests(tutorId)` | `tutor/page.tsx`, `tutor/sessions/new/page.tsx` | 3 |
| `GET /api/tutor/general-requests` | `requests.fetchOpenRequestsForTutor(tutor)` | `tutor/page.tsx` | 3 |
| `GET /api/tutor-attendance/:id` | `tutors.fetchTutorByStudentId()`, `attendance.fetchDaysMissed()`, `sessions.fetchSessionsForTutor()` | `tutor/attendance/page.tsx` | 3 |
| `GET /attendance/getAttendance` | `attendance.fetchAttendanceRecord(date, lunchPeriod)` | `lead/attendance/page.tsx` (today's saved marks), `admin/attendance/page.tsx` | 4 |
| `GET /api/tutor-emails` | `tutors.fetchTutorDirectory()` | `lead/notifications/page.tsx` | 4 |
| `GET /api/tutors/absences?min=` | `attendance.fetchTutorsWithDaysMissed(min)` | `lead/notifications/page.tsx` | 4 |
| `GET /api/sessions/recent` | `sessions.fetchRecentSessions(10)` | `admin/page.tsx` | 5 |

## Other files

| Legacy file | Fate |
| --- | --- |
| `server.js` | Replaced by Next itself. `express-session` and `connect-mongo` are replaced by NextAuth's JWT cookie (the `loginSessions` collection isn't migrated). The once-a-minute role refresh is replaced by the per-request lookup in `getCurrentUser()`. The sign-in gate becomes `authorized()` in `auth.config.ts`. The error handler becomes `error.tsx` files |
| `server/database/connection.js` | `app/lib/mongodb.ts` |
| `server/middleware/roleAuth.js` | `app/lib/roles.ts` (hierarchy, View As roles) + `app/lib/session.ts` (`requireRole`). `wantsJson`/`denyAccess` aren't needed: there are no JSON routes |
| `server/middleware/asyncRoute.js` | Not needed: Next catches errors thrown by pages and actions |
| `server/utils/users.js` | The `signIn` callback in `auth.ts` (allowed domains, default role) + `fetchUserByEmail()` in `app/lib/data/users.ts` |
| `server/utils/dates.js` | `app/lib/dates.ts` (one date rule; no separate attendance offset) |
| `server/utils/attendance.js` | `app/lib/attendance.ts` |
| `server/utils/regex.js` | Not needed: emails and class names are normalized, so lookups are exact |
| `server/utils/emailService.js` | `app/lib/email.ts` |
| `server/model/*.js` | `app/lib/db.ts` + `app/lib/definitions.ts` (see [data-model.md](data-model.md)) |
| `server/model/courses.json` and the option lists (`grades.json`, `lunchPeriods.json`, `daysOfTheWeek.json`, `newReturningOptions.json`) | `app/lib/courses.ts` |
| Helpers inside `router.js` (`cleanText`, `fullName`, `formatSession`, `tutorClassMatchers`, `isAdmin`, `canChangeDevelopers`) | zod schemas, `utils.ts`, the `toX()` converters, and `roles.ts` |
| `views/include/_header.ejs`, `_navbar.ejs`, `_footer.ejs`, `_end.ejs` | `app/layout.tsx`, `app/(app)/layout.tsx`, `app/ui/navbar/*`, `app/ui/footer.tsx`. A `<details>` element replaces the mobile menu toggle |
| `assets/css/styles.css` and the `<style>` blocks in each view | Tailwind classes and theme tokens in `app/ui/global.css` |
| `assets/img/peer-tutoring-logo.png`, `huskieLeaderboardPic.png` | `public/img/peer-tutoring-logo.png` (also copied to `app/icon.png`), `public/img/huskie-leaderboard.png` |
| `assets/js/common.js` (`escapeHtml`, `formatDateOnly`) | Not needed: React escapes text. `formatDateOnly` is in `app/lib/dates.ts` |
| `assets/js/tableTools.js`, `tableExport.js` | `app/ui/data-table/data-table.tsx`, `export.ts` |
| `assets/js/auth.js` | Removed (NextAuth) |
| The other `assets/js/<page>.js` files | The client components listed in [architecture.md](architecture.md#server-and-client-components) |
| `scripts/import-tutors.js`, `scripts/import-from-csv.js` | Not ported. A CSV upload page is a planned student feature; until then admins use Add Tutor |
| `scripts/update-session-counts.js` | Not ported. Admins edit "sessions before the site" on the tutor form; the migration carries the current totals over |
| `scripts/migrate-session-padding.js`, `scripts/backfill-attendance.js` | Removed: counts are computed |
| `scripts/purge-attendance.js` | "Start a new semester" on `/admin/attendance` |
| `scripts/lib/data.js`, `scripts/data/README.md` | Removed with the import scripts. `.gitignore` keeps ignoring `legacy/scripts/data/*` until `legacy/` is deleted |
| `OAUTH_SETUP.md` | Moved to `legacy/` in phase 0. Phase 2 writes a new one for NextAuth (client secret, redirect URIs) |
| `.github/copilot-instructions.md` | Phase 0 replaces it with a short pointer to `AGENTS.md` and this folder (it describes the Express app, which would mislead students on `next-port`). Cleanup writes a full version |
| `.eslintrc.json`, `.prettierrc`, `.prettierignore` | `eslint.config.mjs` from the journal |
| `.vscode/` | The journal's version (`npm run dev`, Chrome on port 3000) |
| `.editorconfig`, `.gitattributes` | Kept (LF line endings) |

## Known problems fixed by the port

These are in today's code. The port fixes each one in the phase listed above.

1. **Attendance uses two date rules.** Attendance records are stored at midnight Central
   *Standard* Time (a fixed UTC−6, even during daylight saving time), while every other
   date is stored at noon UTC. Code that compares them has to know which rule applies. The
   port stores every calendar date at noon UTC.
2. **Counters drift from the records.** Days missed (`Tutor.attendance`) is adjusted by
   differences every time attendance is saved or edited, and the counter update is a
   separate write after the record is saved, so a failure in between leaves it wrong.
   Session totals count the ids in `sessionHistory`, including ids of sessions that no
   longer exist. Three scripts (`backfill-attendance.js`, `update-session-counts.js`,
   `migrate-session-padding.js`) exist to repair them. The port computes both from the
   records.
3. **Attendance links tutors by student ID number** (`tutorId: Number`) and copies their
   names into each record. Fixing a mistyped ID breaks the link to every earlier record.
   The port links by the tutor's `_id`, and keeps the copied name only for display.
4. **Duplicate tutors are possible.** Nothing makes a tutor's email or student ID unique
   in the database; the expertise form checks first, then writes, so two quick saves can
   create two records. The port adds unique indexes.
5. **Roles come from four places:** `Tutor.role`, `Teacher.admin`, the hardcoded
   `DEVELOPER_EMAILS` list, and the email domain (with a hardcoded exclusion list).
   Signing in even writes to the database to keep a developer's tutor record in sync. The
   port keeps every role in `users`.
6. **Email addresses in code.** `roleAuth.js` grants developer and super-developer powers
   to hardcoded student emails, and `users.js` hardcodes a staff exclusion. When those
   students graduate, someone has to edit code. The port has no emails in code: the
   teacher names the developers when running the migration (`--developer`), and the staff
   exclusion is dropped.
7. **Case-insensitive matching everywhere.** Emails and class names are matched with
   case-insensitive regular expressions because older records were saved as typed. The
   migration normalizes them once, so the port's lookups are exact and can use indexes.
8. **A hardcoded Google client ID** is the default in `server/routes/auth.js`. The port
   reads `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` from the environment only.
9. **Browser scripts fetch JSON and build HTML strings.** Most lists are built with
   `innerHTML`, so each value has to be escaped by hand with `escapeHtml`; missing one
   would be a cross-site scripting hole. The port renders with React, which escapes by
   default.
10. **Production pages load Tailwind and ExcelJS from CDNs.** The Tailwind CDN script is
    meant for prototyping, not production, and pages break when the CDN is blocked. The
    port builds Tailwind and installs `exceljs` from npm.
11. **Dead code:** direct requests (`requestType: 'direct'`, the disabled "Request
    Session" button, the respond route, the declined email), the `tutorLeader` field
    (set but never read), and `tutorID` and the other legacy session fields that only old
    records use.
12. **Logging a session makes three separate writes** (insert the session, push it onto
    the tutor's `sessionHistory`, complete the linked request). A failure partway leaves
    them inconsistent. The port makes one insert (plus completing the request) in a
    transaction.
13. **The request board matches classes with regular expressions** built from each
    tutor's class list on every load. The port stores exact class names and uses `$in`.
14. **Feedback by `alert()`, `confirm()` and `prompt()`.** These block the page, can't be
    styled, and aren't announced well by screen readers. The port shows messages in the
    form (`useActionState`, `aria-live`).
15. **Email.** Four different variable names are accepted for the sender and password,
    and a development copy of the database can email real tutors and students. The port
    uses `EMAIL_USER`, `EMAIL_PASSWORD` and `EMAIL_MODE=log` in development.
16. **Things only Atlas can do.** Marking a tutor inactive, adding a teacher, and making a
    teacher an admin all need a direct database edit today. The port adds them to the
    tutor form and the User roles page.
17. **Claiming a request waits on Gmail** before answering the tutor. The port sends the
    email in `after()`.
