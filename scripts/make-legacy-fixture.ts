// Write a small database in the LEGACY shape (as the Express app's Mongoose models stored
// it), with made-up people, so scripts/migrate-from-legacy.ts can be built and tested
// without reading live data. See "Testing the script: the legacy fixture" in
// docs/next-port/data-model.md. Deleted after cutover.
//
//   npx tsx scripts/make-legacy-fixture.ts --to peer-tutor-legacy-fixture [--force] [--with-duplicates]
//
// It writes to the cluster in MONGODB_URI (the development project), and only to a
// database whose name contains "legacy-fixture". It prints what the legacy app would show
// for the fixture, to compare with the migrated result:
//
//   npx tsx scripts/migrate-from-legacy.ts --from peer-tutor-legacy-fixture \
//     --to peer-tutor-next-dev-migrated --semester-start 2026-12-01 \
//     --developer zz-fixture-developer@naperville203.org --force
import { MongoClient, ObjectId } from 'mongodb';
import { loadEnv } from './load-env';

// The fixture's semester start: attendance before it was purged from the legacy counters.
const SEMESTER_START = '2026-12-01';

const WEIGHTS: Record<string, number> = { present: 0, tardy: 0.5, absent: 1, makeup: -1 };

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function parseArgs(argv: string[]) {
  const options = { to: '', force: false, withDuplicates: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--to') options.to = argv[++i] ?? '';
    else if (arg === '--force') options.force = true;
    else if (arg === '--with-duplicates') options.withDuplicates = true;
    else fail(`Unknown option "${arg}".`);
  }
  if (!options.to.includes('legacy-fixture')) {
    fail('Usage: npx tsx scripts/make-legacy-fixture.ts --to peer-tutor-legacy-fixture [--force] [--with-duplicates]\n' +
      '(--to must contain "legacy-fixture", so this can never overwrite a real database)');
  }
  return options;
}

// Legacy attendance days were stored at midnight Central Standard Time (06:00 UTC).
const attendanceDay = (day: string) => new Date(`${day}T06:00:00Z`);
// Legacy session and request dates were stored at noon UTC (older ones weren't).
const noonUtc = (day: string) => new Date(`${day}T12:00:00Z`);

// Fixed ids, so the printed expectations can name records.
const id = (prefix: string, n: number) => new ObjectId(`${prefix}${String(n).padStart(24 - prefix.length, '0')}`);
const T = (n: number) => id('f1', n); // tutors
const S = (n: number) => id('f2', n); // sessions
const R = (n: number) => id('f3', n); // requests
const A = (n: number) => id('f4', n); // attendance records
const E = (n: number) => id('f5', n); // attendance entries
const P = (n: number) => id('f6', n); // teachers

const STU = 'stu.naperville203.org';
const STAFF = 'naperville203.org';
// The address to pass to the migration with --developer (in legacy, the DEVELOPER_EMAILS
// list). It also has an admin teacher record, which --developer must outrank.
export const FIXTURE_DEVELOPER_EMAIL = `zz-fixture-developer@${STAFF}`;

type Tutor = {
  _id: ObjectId;
  role?: string;
  isActive?: boolean;
  tutorFirstName: string;
  tutorLastName: string;
  tutorID: number;
  email: string;
  grade: number;
  returning: boolean;
  lunchPeriod: number;
  daysAvailable: string[];
  classes: string[];
  tutorLeader: boolean;
  attendance: number; // filled in below from the attendance records
  sessionHistory: ObjectId[];
  pastSessionCount?: number;
  __v: number;
};

function buildFixture(withDuplicates: boolean) {
  const tutors: Tutor[] = [
    // 1. Capitals and spaces in the email, class names in the wrong case, with extra spaces
    //    and not in the catalog, a day that isn't a weekday, a grade out of range. Its
    //    history lists a session that was deleted.
    {
      _id: T(1), role: 'tutor', isActive: true, tutorFirstName: ' Alice ', tutorLastName: 'Anders',
      tutorID: 990001, email: ' ZZ-Fixture-Alice@STU.Naperville203.org ', grade: 13, returning: true,
      lunchPeriod: 4, daysAvailable: ['Monday', 'Funday', 'Wednesday'],
      classes: ['algebra 1', '  Geometry  ', 'Underwater Basket Weaving'], tutorLeader: false,
      attendance: 0, sessionHistory: [S(1), S(2), S(99)], pastSessionCount: 3, __v: 4,
    },
    // 2. A lead with no isActive field at all (legacy treats it as active). Its history
    //    shares session 4 with tutor 3.
    {
      _id: T(2), role: 'lead', tutorFirstName: 'Ben', tutorLastName: 'Baker', tutorID: 990002,
      email: `zz-fixture-ben@${STU}`, grade: 12, returning: true, lunchPeriod: 5,
      daysAvailable: ['Tuesday', 'Thursday'], classes: ['Chemistry', 'Biology'], tutorLeader: true,
      attendance: 0, sessionHistory: [S(3), S(4)], pastSessionCount: 0, __v: 2,
    },
    // 3. Inactive, with no other role: a student again. Also lists session 4.
    {
      _id: T(3), role: 'tutor', isActive: false, tutorFirstName: 'Cara', tutorLastName: 'Cole',
      tutorID: 990003, email: `zz-fixture-cara@${STU}`, grade: 11, returning: false, lunchPeriod: 4,
      daysAvailable: ['Friday'], classes: ['Spanish 1'], tutorLeader: false, attendance: 0,
      sessionHistory: [S(4)], __v: 1,
    },
    // 4. No role field (legacy default: tutor) and no pastSessionCount. Session 5 names it
    //    only by its student ID.
    {
      _id: T(4), isActive: true, tutorFirstName: 'Dev', tutorLastName: 'Diaz', tutorID: 990004,
      email: `zz-fixture-dev@${STU}`, grade: 10, returning: false, lunchPeriod: 6,
      daysAvailable: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      classes: ['AP Calculus AB'], tutorLeader: false, attendance: 0, sessionHistory: [], __v: 0,
    },
    // 5. An active tutor with the admin role.
    {
      _id: T(5), role: 'admin', isActive: true, tutorFirstName: 'Eve', tutorLastName: 'Evans',
      tutorID: 990005, email: `zz-fixture-eve@${STU}`, grade: 12, returning: true, lunchPeriod: 5,
      daysAvailable: ['Monday', 'Wednesday'], classes: ['Physics'], tutorLeader: false,
      attendance: 0, sessionHistory: [S(6)], pastSessionCount: 10, __v: 1,
    },
    // 6. A staff member who is an active tutor with the lead role and also has a teacher
    //    record (the tutor record wins, and the report lists the disagreement).
    {
      _id: T(6), role: 'lead', isActive: true, tutorFirstName: 'Finn', tutorLastName: 'Fox',
      tutorID: 990006, email: `zz-fixture-finn@${STAFF}`, grade: 12, returning: true, lunchPeriod: 6,
      daysAvailable: ['Tuesday', 'Thursday'], classes: ['World History'], tutorLeader: true,
      attendance: 0, sessionHistory: [], pastSessionCount: 1, __v: 0,
    },
  ];
  if (withDuplicates) {
    // Same email as tutor 1 except for case: the migration must refuse to write.
    tutors.push({
      ...tutors[0], _id: T(7), tutorID: 990007, email: 'zz-fixture-alice@stu.naperville203.org',
      sessionHistory: [], pastSessionCount: 0,
    });
  }

  const teachers = [
    { _id: P(1), email: `zz-fixture-principal@${STAFF}`, teacherFirstName: 'Pat', teacherLastName: 'Principal', admin: true, __v: 0 },
    { _id: P(2), email: `zz-fixture-teacher@${STAFF}`, teacherFirstName: 'Terry', teacherLastName: 'Teacher', admin: false, __v: 0 },
    { _id: P(3), email: `zz-fixture-finn@${STAFF}`, teacherFirstName: 'Finn', teacherLastName: 'Fox', admin: false, __v: 0 },
    { _id: P(4), email: FIXTURE_DEVELOPER_EMAIL, teacherFirstName: 'Dana', teacherLastName: 'Developer', admin: true, __v: 0 },
  ];

  const sessions = [
    // Current fields, linked by tutorId.
    {
      _id: S(1), sessionDate: noonUtc('2026-12-02'), tuteeName: 'Lee, Sam', tutorName: 'Anders, Alice',
      sessionPeriod: '4th', teacher: 'Jesus Aguilar', department: 'Math', class: 'Algebra 1',
      focusOfSession: 'Homework help', workAccomplished: 'Solved equations.', isMakeup: false,
      tutorId: T(1), __v: 0,
    },
    // Only the old fields: tutee and tutor name parts, subject instead of department, the
    // tutor's student ID as a string, no tutorId, a date not at 12:00 UTC (05:00 UTC, which
    // a page in Chicago showed as the day before but legacy formatted in UTC), and a class
    // name in the wrong case.
    {
      _id: S(2), sessionDate: new Date('2026-12-03T05:00:00Z'), tuteeFirstName: 'Priya', tuteeLastName: 'Shah',
      tutorFirstName: 'Alice', tutorLastName: 'Anders', subject: 'Science', tutorID: '990001',
      sessionPlace: 'Library', tuteeID: '123456', tuteeGrade: '10', sessionPeriod: '4th',
      teacher: 'Liz Brucker', class: 'chemistry', focusOfSession: 'Test review',
      workAccomplished: 'Reviewed stoichiometry.', isMakeup: true, __v: 0,
    },
    // Linked by tutorId and listed in tutor 2's history.
    {
      _id: S(3), sessionDate: noonUtc('2026-12-08'), tuteeName: 'Bell, Marcus', tutorName: 'Baker, Ben',
      sessionPeriod: '5th', teacher: 'Liz Brucker', department: 'Science', class: 'Biology',
      focusOfSession: 'Concept review', workAccomplished: 'Cell organelles.', isMakeup: false,
      tutorId: T(2), __v: 0,
    },
    // Listed in the histories of tutors 2 and 3: the first (tutor 2) wins.
    {
      _id: S(4), sessionDate: noonUtc('2026-12-09'), tuteeName: 'Romero, Lucia', tutorName: 'Baker, Ben',
      sessionPeriod: 'WIN', teacher: 'Liz Brucker', department: 'Science', class: 'Chemistry',
      focusOfSession: 'Quiz corrections', workAccomplished: 'Fixed quiz 3.', isMakeup: false, __v: 0,
    },
    // Names tutor 4 by its student ID string, but is in no history: legacy credited it to no
    // one, so the migration leaves it unlinked and reports it.
    {
      _id: S(5), sessionDate: noonUtc('2026-12-10'), tuteeName: 'Grant, Theo', tutorName: 'Diaz, Dev',
      sessionPeriod: '6th', teacher: 'Jesus Aguilar', department: 'Math', class: 'AP Calculus AB',
      focusOfSession: 'Test review', workAccomplished: 'Limits.', isMakeup: false, tutorID: '990004', __v: 0,
    },
    // Linked by tutorId to tutor 5 and listed in its history.
    {
      _id: S(6), sessionDate: noonUtc('2026-12-11'), tuteeName: 'Fischer, Maya', tutorName: 'Evans, Eve',
      sessionPeriod: '5th', teacher: 'Liz Brucker', department: 'Science', class: 'Physics',
      focusOfSession: 'Homework help', workAccomplished: 'Kinematics.', isMakeup: false, tutorId: T(5), __v: 0,
    },
    // Can't be linked to anyone: reported, and kept with tutorId null.
    {
      _id: S(7), sessionDate: noonUtc('2026-12-14'), tuteeName: 'Kim, Jonah', tutorName: 'Gone, Graduated',
      sessionPeriod: '4th', teacher: '', department: 'English', class: 'English 2',
      focusOfSession: 'Essay', workAccomplished: 'Thesis statements.', isMakeup: false, tutorID: '123', __v: 0,
    },
  ];

  const request = (n: number, fields: Record<string, unknown>) => ({
    _id: R(n),
    studentEmail: ` ZZ-Fixture-Student${n}@STU.naperville203.org`,
    studentFirstName: 'Stu',
    studentLastName: `Dent${n}`,
    studentID: `55500${n}`,
    studentGrade: '10',
    requestType: 'general',
    subject: 'Math',
    class: 'Algebra 1',
    topic: `Topic ${n}`,
    preferredDate: noonUtc('2026-12-15'),
    preferredPeriod: '4',
    additionalNotes: n === 1 ? 'Before the quiz, please.' : undefined,
    status: 'pending',
    createdAt: new Date('2026-12-10T15:00:00Z'),
    updatedAt: new Date('2026-12-10T15:00:00Z'),
    __v: 0,
    ...fields,
  });
  const requests = [
    request(1, {}),
    request(2, {
      status: 'accepted', tutorId: T(1), tutorName: 'Alice Anders', tutorEmail: 'ZZ-Fixture-Alice@stu.naperville203.org',
      responseMessage: 'See you at lunch.', respondedAt: new Date('2026-12-11T15:00:00Z'), preferredPeriod: '5',
    }),
    request(3, {
      status: 'completed', tutorId: T(2), tutorName: 'Ben Baker', tutorEmail: `zz-fixture-ben@${STU}`,
      subject: 'Science', class: ' biology ', preferredDate: new Date('2026-12-08T18:30:00Z'),
    }),
    request(4, { requestType: 'direct', status: 'declined', tutorId: T(4), tutorName: 'Dev Diaz', tutorEmail: `zz-fixture-dev@${STU}` }),
    request(5, { requestType: 'direct', status: 'pending', tutorId: T(5) }),
    request(6, { preferredPeriod: 'Lunch' }),
  ];

  // Attendance: records before and after the semester start, every status, a future
  // makeup, an entry whose student ID matches no tutor, and a record not at 06:00 UTC.
  type Entry = { n: number; tutor: number | null; studentId?: number; status: string; futureAbsence?: string };
  const record = (n: number, date: Date, lunchPeriod: number, entries: Entry[]) => ({
    _id: A(n),
    date,
    lunchPeriod,
    tutors: entries.map((entry) => {
      const tutor = entry.tutor ? tutors.find((t) => t._id.equals(T(entry.tutor!)))! : null;
      return {
        _id: E(entry.n),
        tutorId: tutor ? tutor.tutorID : entry.studentId!,
        tutorFirstName: tutor ? tutor.tutorFirstName.trim() : 'Former',
        tutorLastName: tutor ? tutor.tutorLastName : 'Tutor',
        email: tutor ? tutor.email.trim() : `zz-fixture-former@${STU}`,
        status: entry.status,
        futureMakeup: Boolean(entry.futureAbsence),
        ...(entry.futureAbsence ? { futureAbsenceDate: noonUtc(entry.futureAbsence) } : {}),
      };
    }),
    createdAt: new Date(date.getTime() + 13 * 3600000),
    updatedAt: new Date(date.getTime() + 13 * 3600000),
    __v: 0,
  });
  const attendances = [
    // Before the semester start (purged from the legacy counters).
    record(1, attendanceDay('2026-11-18'), 4, [{ n: 1, tutor: 1, status: 'absent' }, { n: 2, tutor: 3, status: 'absent' }]),
    record(2, attendanceDay('2026-11-19'), 5, [{ n: 3, tutor: 2, status: 'tardy' }]),
    // After it.
    record(3, attendanceDay('2026-12-02'), 4, [
      { n: 4, tutor: 1, status: 'absent' },
      { n: 5, tutor: 3, status: 'present' },
      { n: 6, tutor: null, studentId: 991234, status: 'absent' }, // no tutor has this ID
    ]),
    record(4, attendanceDay('2026-12-03'), 5, [{ n: 7, tutor: 2, status: 'tardy' }, { n: 8, tutor: 5, status: 'present' }]),
    record(5, attendanceDay('2026-12-04'), 4, [{ n: 9, tutor: 1, status: 'makeup' }, { n: 10, tutor: 3, status: 'absent' }]),
    // Stored at midnight UTC on the 7th instead of midnight CST. That falls in legacy's
    // lookup range for the 6th (06:00 UTC to 05:59 UTC the next day), so legacy showed it
    // on the 6th, and the migration keeps it there.
    record(6, new Date('2026-12-07T00:00:00Z'), 6, [{ n: 11, tutor: 4, status: 'absent' }, { n: 12, tutor: 6, status: 'tardy' }]),
    record(7, attendanceDay('2026-12-09'), 5, [
      { n: 13, tutor: 2, status: 'present' },
      { n: 14, tutor: 5, status: 'makeup', futureAbsence: '2026-12-18' },
    ]),
    record(8, attendanceDay('2026-12-10'), 6, [{ n: 15, tutor: 4, status: 'tardy' }, { n: 16, tutor: 6, status: 'absent' }]),
    // A second record for 2026-11-18 lunch 4, stored at an odd time and saved before record
    // 1, as early legacy versions did (with an entry for student ID 0, a placeholder). The
    // migration keeps the most recently saved one (record 1) and drops this one.
    {
      ...record(9, new Date('2026-11-18T16:20:00Z'), 4, [
        { n: 17, tutor: 1, status: 'tardy' },
        { n: 18, tutor: null, studentId: 0, status: 'present' },
      ]),
      updatedAt: new Date('2026-11-18T16:20:00Z'),
    },
  ];

  // Legacy counters: the weights since the semester start (the counters were purged
  // then), except tutor 4, whose counter is 1 higher than its records. The new app counts
  // the records, so tutor 4's days missed changes from 2.5 to 1.5 and the report lists it.
  const start = attendanceDay(SEMESTER_START);
  for (const tutor of tutors) {
    tutor.attendance = attendances
      .filter((a) => a.date >= start && !a._id.equals(A(9)))
      .flatMap((a) => a.tutors)
      .filter((entry) => entry.tutorId === tutor.tutorID)
      .reduce((sum, entry) => sum + WEIGHTS[entry.status], 0);
  }
  tutors.find((t) => t._id.equals(T(4)))!.attendance += 1;

  return { tutors, teachers, sessions, requests, attendances };
}

// What the legacy app shows for each tutor and a few dates, to check the migration with.
function printExpectations(fixture: ReturnType<typeof buildFixture>) {
  const utcDate = (date: Date) => date.toLocaleDateString('en-US', { timeZone: 'UTC' });
  console.log('\nWhat the legacy app shows (compare with the migrated database):');
  console.log('  tutor                      total sessions  days missed');
  for (const tutor of fixture.tutors) {
    const total = tutor.sessionHistory.length + (tutor.pastSessionCount ?? 0);
    console.log(`  ${tutor._id.toString()}  ${String(total).padStart(14)}  ${String(tutor.attendance).padStart(11)}  ${tutor.tutorFirstName.trim()} ${tutor.tutorLastName}`);
  }
  console.log('\n  dates as the legacy pages format them:');
  for (const session of fixture.sessions.slice(0, 2)) {
    console.log(`  session ${session._id.toString()}: ${utcDate(session.sessionDate)}`);
  }
  const request3 = fixture.requests[2];
  console.log(`  request ${request3._id.toString()} preferred date: ${utcDate(request3.preferredDate as Date)}`);
  for (const record of [fixture.attendances[2], fixture.attendances[5]]) {
    // Legacy looked attendance up by the Central day (fixed UTC-6).
    const day = new Date(record.date.getTime() - 6 * 3600000).toISOString().slice(0, 10);
    console.log(`  attendance ${record._id.toString()}: ${day}, lunch ${record.lunchPeriod}`);
  }
  console.log(`\nMigrate it with --semester-start ${SEMESTER_START} --developer ${FIXTURE_DEVELOPER_EMAIL}.`);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const envFile = loadEnv();
  const uri = process.env.MONGODB_URI;
  if (!uri) fail(`MONGODB_URI is not set (looked in ${envFile}).`);

  const client = new MongoClient(uri);
  await client.connect();
  try {
    const db = client.db(options.to);
    const existing = await db.listCollections({}, { nameOnly: true }).toArray();
    if (existing.length > 0) {
      if (!options.force) fail(`"${options.to}" already has collections. Use --force to replace it.`);
      await db.dropDatabase();
    }

    const fixture = buildFixture(options.withDuplicates);
    await db.collection('tutors').insertMany(fixture.tutors);
    await db.collection('teachers').insertMany(fixture.teachers);
    await db.collection('sessions').insertMany(fixture.sessions);
    await db.collection('tutoringrequests').insertMany(fixture.requests);
    await db.collection('attendances').insertMany(fixture.attendances);
    // Collections the migration doesn't copy, which it should report.
    await db.collection('loginSessions').insertOne({ _id: 'fixture-session' as unknown as ObjectId, session: '{}', expires: new Date() });
    await db.collection('oldnotes').insertOne({ note: 'a collection no code uses' });

    console.log(`Wrote the legacy fixture to "${options.to}"${options.withDuplicates ? ' (with duplicate tutors)' : ''}:`);
    for (const name of ['tutors', 'teachers', 'sessions', 'tutoringrequests', 'attendances', 'loginSessions', 'oldnotes']) {
      console.log(`  ${name.padEnd(18)} ${await db.collection(name).countDocuments()}`);
    }
    printExpectations(fixture);
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
