# Data model and migration

The app uses the native `mongodb` driver with typed collections, as in the journal
(`getEntriesCollection()` → `Collection<EntryDocument>`).

Two kinds of type sit side by side:
- **Document types** (`TutorDocument`, `AttendanceDocument`, …) live in `app/lib/db.ts`.
  They are the shape stored in MongoDB: `ObjectId`, `Date`.
- **UI types** (`Tutor`, `AttendanceRecord`, …) live in `app/lib/definitions.ts`. They
  are the serializable shape that components receive: string ids and ISO date strings.
  The data functions convert between the two with `toX(doc)`.

Shared value types (`Role`, `LunchPeriod`, `Weekday`, `AttendanceStatus`) come from
`roles.ts`, `courses.ts` and `attendance.ts`, so the lists that validate forms and the
types that describe documents can't disagree.

## Collections

The legacy database was written by Mongoose. Its collection names are the lowercased,
pluralized model names. The migration copies each legacy collection into its new
counterpart **in a new database**.

| New collection | Legacy collection | Change |
| --- | --- | --- |
| `users` | `tutors.role`, `teachers`, the `--developer` emails | New: one document per person, holding their role |
| `tutors` | `tutors` | Field names cleaned up. `role` moves to `users`. The `attendance` counter, `sessionHistory` and `tutorLeader` are removed. Emails and class names are normalized |
| `tutoringSessions` | `sessions` | Renamed, so "session" only means a login session in the auth code. Legacy fields are folded into the current ones. Every session is linked to its tutor by `_id` |
| `tutoringRequests` | `tutoringrequests` | `requestType` is removed (direct requests are gone). `class` becomes `className`. Lunch periods become numbers |
| `attendance` | `attendances` | Dates follow the one date rule. `tutors` becomes `entries`, linked to tutors by `_id` |
| `settings` | — | New: the semester start date for days missed |
| — | `teachers` | Merged into `users` |
| — | `loginSessions` | Not migrated (NextAuth keeps the login in a cookie) |

### `users`

```ts
type UserDocument = {
  _id: ObjectId;
  email: string;                // lowercased; unique
  name: string;                 // from Google; "First Last" for migrated or added people
  role: Role;                   // 'student' | 'tutor' | 'lead' | 'teacher' | 'admin' | 'developer'
  googleId: string | null;      // set at sign-in
  createdAt: Date;
  lastSignInAt: Date | null;    // null until the person first signs in
};
```

Who writes a role, and when:
- **First sign-in** (`signIn` callback in `auth.ts`): an upsert by email. `$setOnInsert`
  gives a new user the default role for their domain (`teacher` for `naperville203.org`,
  `student` for `stu.naperville203.org`). Every sign-in updates `name`, `googleId` and
  `lastSignInAt`.
- **`changeRole`** (User roles page, admins): any role, except that only someone acting
  as a developer (not in View As) can give the developer role or change a developer's
  role. Nobody can change their own role, so an admin can't lock themselves out by
  accident.
- **`addUser`** (User roles page, admins): adds a person who hasn't signed in yet (a new
  teacher, say) with a role. The email must be a district address. If the person already
  exists, the action says to change their role in the table instead.
- **`createTutor` and `saveMyExpertise`** (the first save of a tutor record): upsert the
  person's user and set the role to `tutor` if they are new or currently `student`. A
  higher role (lead, teacher, admin, developer) is never lowered. This replaces legacy's
  "keep the access the account already has".
- **`updateTutor`** with Active unchecked, and **`deleteTutor`**: if the person's role is
  `tutor` or `lead`, set it back to the default for their domain. Legacy did the same
  thing indirectly: an inactive or missing tutor record was ignored at sign-in. Checking
  Active again raises `student` back to `tutor`.

### `tutors`

The program's roster: who tutors, when, and in what. Permissions come from `users`; a
tutor record says nothing about access.

```ts
type TutorDocument = {
  _id: ObjectId;                // legacy _id kept
  email: string;                // lowercased; unique; matches users.email
  studentId: number;            // legacy tutorID; unique
  firstName: string;
  lastName: string;
  grade: 9 | 10 | 11 | 12;
  returning: boolean;
  lunchPeriod: LunchPeriod;     // 4 | 5 | 6
  daysAvailable: Weekday[];     // 'Monday' … 'Friday'
  classes: string[];            // names from ALL_CLASSES in courses.ts
  isActive: boolean;            // inactive tutors are left off attendance, the board and Find a tutor
  pastSessionCount: number;     // sessions before the site (see "Session counts")
  createdAt: Date;
  updatedAt: Date;
};
```

- A tutor's own expertise form can change their name, grade, returning, lunch period, days
  and classes. Only admins (the tutor form under `/tutors`) can change email, student ID,
  Active and `pastSessionCount`, as in legacy.
- The leaderboard lists every tutor, active or not, as legacy does.

### `tutoringSessions`

```ts
type TutoringSessionDocument = {
  _id: ObjectId;                // legacy _id kept
  tutorId: ObjectId | null;     // null only for legacy sessions the migration can't link
  tutorName: string;            // "Last, First" when logged (kept if the tutor is deleted)
  tuteeName: string;            // "Last, First"
  date: Date;                   // calendar date at 12:00 UTC
  period: string;               // SESSION_PERIODS for new sessions: '4th' | '5th' | '6th' | 'WIN' | 'RAT'
  teacher: string;              // from COURSES[department].teachers
  department: string;           // a COURSES key
  className: string;            // from COURSES[department].classes
  focus: string;                // legacy focusOfSession
  workAccomplished: string;
  isMakeup: boolean;
  requestId: ObjectId | null;   // new: the request this session completed
  createdAt: Date;
};
```

### `tutoringRequests`

```ts
type TutoringRequestDocument = {
  _id: ObjectId;                // legacy _id kept
  studentEmail: string;         // lowercased; the account that asked (from the session, never the form)
  studentFirstName: string;
  studentLastName: string;
  studentNumber: string;        // legacy studentID; optional on the form
  studentGrade: string;         // optional on the form
  subject: string;              // a COURSES key
  className: string;            // from COURSES[subject].classes
  topic: string;
  preferredDate: Date;          // calendar date at 12:00 UTC; not before today when created
  preferredPeriod: LunchPeriod; // legacy '4' | '5' | '6'
  notes: string;                // legacy additionalNotes
  status: 'pending' | 'accepted' | 'completed' | 'declined'; // 'declined' only on legacy records
  tutorId: ObjectId | null;     // set when a tutor claims it
  tutorName: string | null;     // "First Last"
  tutorEmail: string | null;
  responseMessage: string;      // the tutor's note to the student when claiming
  respondedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};
```

The request life cycle:
1. A student creates it as `pending`. It shows on the board of every active tutor whose
   `classes` include its `className`, until its `preferredDate` has passed (in Chicago
   time).
2. A tutor claims it with one conditional update: `status: 'pending'` and `className` in
   their classes → `accepted` with their `tutorId`, name and email. A second tutor's claim
   finds nothing to update and gets "This request is no longer available". The student
   is emailed.
3. The tutor logs the session from it, and `logSession` changes it from `accepted` to
   `completed` (only that tutor's request, and only while `accepted`).

### `attendance`

One document per school day and lunch period.

```ts
type AttendanceDocument = {
  _id: ObjectId;                // legacy _id kept
  date: Date;                   // calendar date at 12:00 UTC (legacy: midnight CST)
  lunchPeriod: LunchPeriod;
  entries: AttendanceEntry[];   // legacy `tutors`
  createdAt: Date;
  updatedAt: Date;
};

type AttendanceEntry = {
  _id: ObjectId;                // legacy _id kept; the admin editor changes one entry by _id
  tutorId: ObjectId | null;     // null only for legacy entries whose student ID matches no tutor
  studentId: number;            // copied for display and export
  firstName: string;            // copied for display (kept if the tutor is deleted)
  lastName: string;
  email: string;
  status: AttendanceStatus;     // 'present' | 'tardy' | 'absent' | 'makeup'
  futureMakeup: boolean;        // a makeup done ahead of a planned absence
  futureAbsenceDate: Date | null; // calendar date at 12:00 UTC
};
```

`saveAttendance` replaces the whole document for (today, lunch period) with one
`findOneAndUpdate(…, { upsert: true })`, as legacy does. The entries are the scheduled
tutors who were marked, plus the selected makeups. The unique index on
`{ date, lunchPeriod }` means two leads saving at once can't create two records; the
action retries once as a plain update if it gets a duplicate-key error, as legacy does.

### `settings`

```ts
type SettingsDocument = {
  _id: 'attendance';
  semesterStart: Date;          // calendar date at 12:00 UTC; days missed count from here
};
```

## Indexes

`ensureIndexes()` in `db.ts` creates them. The seed route and the migration script call
it.

| Collection | Index | Why |
| --- | --- | --- |
| `users` | `{ email: 1 }` unique | sign-in lookup; one user per email |
| `tutors` | `{ email: 1 }` unique, `{ studentId: 1 }` unique | no duplicate tutors (problem 4) |
| `tutors` | `{ classes: 1 }` | Find a tutor, the request board |
| `tutoringSessions` | `{ tutorId: 1, date: -1 }`, `{ date: -1 }` | session counts and history; the session table |
| `tutoringRequests` | `{ status: 1, className: 1, preferredDate: 1 }` | the request board |
| `tutoringRequests` | `{ tutorId: 1, status: 1 }`, `{ studentEmail: 1 }` | a tutor's claimed requests; a student's requests (a candidate feature) |
| `attendance` | `{ date: 1, lunchPeriod: 1 }` unique | one record per day and lunch period |
| `attendance` | `{ 'entries.tutorId': 1, date: 1 }` | days missed |

## Counting rules

### Days missed

```
days missed = Σ STATUS_WEIGHTS[entry.status]   over the tutor's entries with date ≥ semesterStart
```

The attendance records are the only source (decided 2026-12-23). There is no counter to
correct: to change someone's days missed, an admin fixes the day's record on the Admin
Attendance page.

The weights are absent +1, tardy +0.5, makeup −1 and present 0, as in legacy
`server/utils/attendance.js`. A future makeup counts as a makeup on the day it happens.
The number can go below 0, as legacy's counter could. `fetchDaysMissed(tutorIds?)` runs
one aggregation (`$match` on the date, `$unwind` entries, `$group` by `tutorId` with a
`$switch` on the status).

It's used by the tutor table (Absences), the attendance page (who needs a makeup), the
notifications page (the threshold), and the tutor's own attendance page.

"Start a new semester" (admins, `/admin/attendance`) asks for a date and saves it as
`semesterStart`. Nothing else changes: the older records stay, and simply stop counting.

### Session counts

```
total sessions = (number of tutoringSessions with tutorId = tutor._id) + tutor.pastSessionCount
```

`fetchSessionCounts()` groups `tutoringSessions` by `tutorId` in one aggregation. The
leaderboard sorts all tutors by this total and shows the top 15 (the podium is the top 3).

## Seed data (`/seed`)

`app/seed/route.ts` is the same idea as in the journal. Every developer has their own
database (`peer-tutor-next-dev-<name>`), and `/seed` only touches the one named in their
`MONGODB_URI`. It returns 403 when `NODE_ENV === 'production'`. Otherwise it calls
`seedDatabase()` in `app/lib/seed.ts`.

**`seedDatabase()` refuses to touch any database whose name doesn't start with
`peer-tutor-next-dev`**, which covers the teacher's, each student's and the test site's.
That keeps it away from
`test` (the live legacy data, and the driver's default when a connection string names no
database), `peer-tutor` and `peer-tutor-rehearsal`. It returns an error that names the
database and changes nothing. If the name passes, it:
- calls `ensureIndexes()`
- clears `tutors`, `tutoringSessions`, `tutoringRequests`, `attendance` and `settings`,
  and deletes the users whose email ends in `@example.com` (the placeholder people). It
  never deletes anyone else, so your own user and role survive.
- inserts `placeholder-data.ts`:
  - about 15 tutors spread over lunches 4–6, with different days and classes, two of them
    inactive, all with `@example.com` emails (so nothing can ever email a real person)
  - their users (two of them leads), plus a placeholder teacher and admin
  - about 40 sessions over the past month, some linked to completed requests
  - tutoring requests in every state: pending ones in the coming days (some matching the
    tutors' classes, one matching none), one whose date has passed, accepted and
    completed ones
  - attendance for each lunch period over the last 10 school days, with every status
    represented, including a future makeup
  - `semesterStart` 30 days ago, and a `pastSessionCount` on a few tutors so the
    leaderboard has a spread
- returns the counts it inserted.

To get the developer role in a new development database, run
`npx tsx scripts/seed.ts --developer <your email>` instead of visiting `/seed` (or sign in
once and set `role` to `'developer'` on your `users` document in Atlas). After that, use the
User roles page.

**On the test site**, `/seed` is off because the server runs in production mode. The
teacher runs the same seed from the server instead (see
[deployment.md](deployment.md#set-up-the-test-site-end-of-phase-2)):

```
npx tsx scripts/seed.ts --developer <email>
```

It calls `seedDatabase()`, so the same database-name check applies. `--developer`
creates or updates that email's `users` document with the developer role, so the test
site has someone who can hand out roles.

## Migration script (`scripts/migrate-from-legacy.ts`)

Run it with:

```
npx tsx scripts/migrate-from-legacy.ts --from test --to peer-tutor-rehearsal --semester-start 2027-01-05 \
    --developer you@naperville203.org [--dry-run] [--force] [--verbose]
```

Only the teacher runs it against the live `test` database. Claude tests it against the
[legacy fixture](#testing-the-script-the-legacy-fixture).

- It reads `MONGODB_URI` for the cluster, from `.env.local` on a laptop or
  `.env.production.local` on a server (`scripts/load-env.ts`, as in the school store).
  `--from` and `--to` name databases on it, so the database named in `MONGODB_URI`
  doesn't matter here. If the legacy database is on a different cluster, put its connection
  string in `LEGACY_MONGODB_URI`.
- **It never writes to `--from`.** It only reads, so it is safe to run against the live
  legacy database while the legacy app is running. It refuses to run if `--from` and
  `--to` are the same database.
- `--semester-start` is required. Days missed in the new app count from this date.
- `--developer <email>` gives that person the developer role; repeat it for each one. It
  replaces legacy's `DEVELOPER_EMAILS` list, so no address is written into the new code,
  and the teacher decides at cutover who is still a developer. The report warns if no one
  ends up a developer.
- `--dry-run` does every conversion in memory and prints the report, but writes nothing.
- Without `--force`, it refuses to write to a `--to` database whose new collections hold
  any documents. `--force` empties them first. **This is what makes it re-runnable:**
  each run rebuilds the target from the current legacy data (for a fresh development
  copy, a rehearsal, or the final cutover).
- It writes in this order: `ensureIndexes()`, then `users`, `tutors`, `tutoringSessions`,
  `tutoringRequests`, `attendance`, `settings`.
- **It verifies its own work.** After writing, it runs the app's own counting code on the
  new database. Every tutor's total sessions must equal legacy's
  (`sessionHistory.length + pastSessionCount`), and every tutor's days missed must equal
  what the migrated records give. It prints the number of mismatches, which must be 0.
- **It lists the days missed that change at cutover.** Legacy's `attendance` counter
  drifted from the records for some tutors (see route-map.md, problem 2). The new app
  counts only the records, so for each tutor whose counter differs, the report shows
  "counter → records". The teacher checks those against their own sheet, and fixes any
  wrong day on the Admin Attendance page after cutover.
- **Blocking anomalies** stop it before it writes anything (the dry run lists them all):
  two legacy tutors with the same email or the same student ID once normalized, or a
  tutor with no email or no numeric student ID. The unique indexes can't store them, so
  they have to be fixed in the legacy app (or in the legacy database, by the teacher)
  first.
- Everything else unusual is reported and handled by the rules below. A session without a
  valid date and a request without a valid preferred date are skipped and listed.
- **It suggests a semester start.** Legacy reset the counters with `purge-attendance.js`
  (or recomputed them from a date with `backfill-attendance.js --since`), so at the date
  of the last reset, counters and records agree for almost every tutor. The report lists
  the attendance days that would change the fewest tutors' numbers.
- **The report holds no student data.** It identifies records by `_id` and gives counts,
  so the teacher can paste it into a PR. `--verbose` adds names and emails, for the
  teacher's own use.

Conversions:

| Legacy | New |
| --- | --- |
| `_id` of tutors, sessions, requests, attendance records and entries | Kept, so references still work |
| Every email | Trimmed and lowercased |
| `tutors.tutorFirstName`, `tutorLastName`, `tutorID` | `firstName`, `lastName` (trimmed), `studentId` |
| `tutors.grade`, `lunchPeriod` | Numbers. Values outside 9–12 or 4–6 are reported |
| `tutors.daysAvailable` | Kept if in `WEEKDAYS`; anything else is dropped and reported |
| `tutors.classes` and every `class` field | Matched to `ALL_CLASSES` ignoring case and spaces, and stored with the catalog's spelling. Names with no match are kept as they are and reported (they still display, but won't match a request) |
| `tutors.isActive` missing | `true` |
| `tutors.role`, `teachers`, the `--developer` emails | `users`; see the next table |
| `tutors.sessionHistory` | Each listed session that exists gets `tutorId` set to this tutor (a session claimed by two tutors is reported, and the first wins) |
| `tutors.pastSessionCount` | legacy total (`sessionHistory.length + pastSessionCount`) − sessions now linked to the tutor. This keeps every total the same, including ids of deleted sessions. A negative result is set to 0 and reported |
| `tutors.attendance` (days missed) | Dropped: days missed are counted from the records. Tutors whose counter differs from the records since `--semester-start` are listed with both numbers |
| `tutors.tutorLeader` | Dropped |
| `sessions.tuteeName`, `tutorName` missing | "Last, First" from `tuteeLastName` + `tuteeFirstName` (or the tutor fields), as `formatSession()` does |
| `sessions.department` missing | Legacy `subject` |
| `sessions.sessionPeriod`, `focusOfSession` | `period`, `focus` |
| `sessions.sessionDate` | The same UTC calendar day at 12:00 UTC (it is already formatted in UTC, so the displayed date doesn't change). Values not at 12:00 UTC are counted in the report |
| `sessions.tutorId` | The tutor whose `sessionHistory` lists it, else `null`. Legacy credited sessions only through `sessionHistory` (the leaderboard counted it and the tutor's attendance page listed it), so this keeps every total and every tutor's list the same. A session that names a tutor (its `tutorId`, or a `tutorID` string matching a student ID) but is in no history is reported with that tutor, so the teacher can add it to the history in legacy before the final run |
| `sessions.tutorFirstName`, `tuteeFirstName`, `subject`, `tutorID`, `sessionPlace`, `tuteeID`, `tuteeGrade` | Dropped after the fallbacks above |
| `sessions` `createdAt` | The time inside the legacy `_id` (legacy didn't store it) |
| `tutoringrequests.requestType` | Dropped. Direct requests are counted in the report; they keep their status |
| `tutoringrequests.preferredPeriod` | A number. Anything else is reported and stored as 0 |
| `tutoringrequests.studentID`, `additionalNotes` | `studentNumber`, `notes` |
| `tutoringrequests.preferredDate` | The same UTC calendar day at 12:00 UTC |
| `attendances.date` (midnight UTC−6) | The calendar day it was stored for (date − 6 hours, read in UTC) at 12:00 UTC. Values not at 06:00 UTC are counted in the report |
| Two `attendances` records for the same day and lunch period once converted | The most recently saved one is kept and the others are dropped (listed with their entry counts). In legacy, saving a day again replaced its record; early versions stored dates at odd times, so a re-save, or the February 2026 import of the paper sheets, made a second one instead |
| `attendances.tutors[].tutorId` (student ID number) | `studentId`, plus `tutorId` = the `_id` of the tutor with that student ID, or `null` (reported; these entries can't count toward anyone's days missed, which matches legacy, where the counter update found no tutor) |
| `attendances.tutors[].futureAbsenceDate` | The same UTC calendar day at 12:00 UTC |
| Mongoose `__v` | Dropped |
| `loginSessions` and any collection the code doesn't use | Not migrated; reported with their document counts |

How each person's `users` document is made, mirroring legacy `resolveUser()`:

| Who | Role |
| --- | --- |
| An email passed with `--developer` (legacy's `DEVELOPER_EMAILS`) | `developer` |
| An active tutor (`isActive !== false`) | That tutor's `role` (`tutor` if missing) |
| An email in `teachers` | `admin` if `admin` is true, otherwise `teacher` |
| An inactive tutor with none of the above | The default for their domain |

The first matching row wins, as in legacy. Legacy's `AUTO_TEACHER_ROLE_EXCLUSIONS` is
dropped (decided 2026-12-22): that staff account gets the default teacher role when it
signs in, like every other staff account. When a teacher record and an active tutor
record disagree, the report lists them. `name` comes from the tutor record, else the
teacher record, else the part of the email before `@`. Everyone else gets their user
document when they first sign in.

The report ends with counts per collection (legacy → new) and the verification result.

### Testing the script: the legacy fixture

`scripts/make-legacy-fixture.ts` lets the script be built and tested without reading live
data. It writes a small database in the **legacy** shape, the way Mongoose stored it,
with made-up people:

```
npx tsx scripts/make-legacy-fixture.ts --to peer-tutor-legacy-fixture [--force] [--with-duplicates]
```

The fixture contains at least one of every case the conversion rules handle:
- emails with capital letters or spaces; class names in the wrong case, with extra
  spaces, or not in the catalog; a day that isn't a weekday; out-of-range grades
- active, inactive and `isActive`-missing tutors with each legacy role, a teacher record
  for an admin and one for a teacher, one teacher who is also an active tutor with a
  different role, and an address to pass with `--developer` that also has an admin
  teacher record
- `sessionHistory` lists with linked sessions, a session with no `tutorId`, the id of a
  deleted session, and one session listed by two tutors; some `pastSessionCount`s
- sessions that only have the old fields (`tuteeFirstName`, `subject`, a `tutorID`
  string), and a `sessionDate` that isn't at 12:00 UTC
- requests in every status, direct ones included, with string lunch periods
- attendance records at midnight CST from before and after the semester start, every
  status, a future makeup, an entry whose student ID matches no tutor, and a second
  record for one day and lunch period, saved earlier at an odd time; days-missed
  counters that agree with the records, except for one tutor whose counter is off (so the
  report must list that tutor's change)
- `__v`, `tutorLeader`, a `loginSessions` collection and one unused collection

The made-up people have obviously fake district addresses (`zz-fixture-…`), because the
role rules depend on the domain. Nothing ever emails them: the migration sends no email.

The script prints what the legacy app would show for the fixture (each tutor's total
sessions and days missed, and a few dates as legacy formats them), so the migrated result
can be checked against it. Migrate it into its own database,
`peer-tutor-next-dev-migrated`, so the test never empties the shared
`peer-tutor-next-dev`. `--with-duplicates` adds two tutors whose emails differ only
in case, to check that the migration refuses to write.

### Cutover order

See [deployment.md](deployment.md#cutover-phase-6) for the commands:
1. After school, stop the legacy app (`peer-tutor-legacy` on `se-prod`).
2. Back up the legacy database.
3. Install the new app's build on `se-prod`, and from its folder, the teacher runs the
   migration from `test` into `peer-tutor`.
4. Point the new app's settings at `peer-tutor`, restart it, and announce
   `peertutor.nnhsse.org`.

The legacy database is never modified, so rolling back means starting the legacy app
again. Anything entered in the new app after cutover would then be lost.
