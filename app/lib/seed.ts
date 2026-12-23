// Loads the placeholder data into the database named in MONGODB_URI. Used by /seed in
// development and by scripts/seed.ts on the test site. See "Seed data" in
// docs/next-port/data-model.md.
import { ObjectId } from 'mongodb';
import {
  AttendanceDocument,
  AttendanceEntry,
  ensureIndexes,
  getAttendanceCollection,
  getDb,
  getSettingsCollection,
  getTutoringRequestsCollection,
  getTutoringSessionsCollection,
  getTutorsCollection,
  getUsersCollection,
  TutorDocument,
  TutoringRequestDocument,
  TutoringSessionDocument,
  UserDocument,
} from '@/app/lib/db';
import { ATTENDANCE_STATUSES, AttendanceStatus } from '@/app/lib/attendance';
import { COURSES, Department, LUNCH_PERIODS } from '@/app/lib/courses';
import { addDays, parseDateOnly, todayInSchoolZone, weekdayOf } from '@/app/lib/dates';
import { lastFirst } from '@/app/lib/utils';
import {
  PLACEHOLDER_EMAIL_DOMAIN,
  requests,
  sessions,
  staff,
  tutees,
  tutors,
} from '@/app/lib/placeholder-data';

// The seed only ever touches databases whose names start with this: each developer's
// (peer-tutor-next-dev-<name>), the teacher's (peer-tutor-next-dev) and the test site's.
// That keeps it away from the live legacy data (test, which is also the driver's default
// when a connection string names no database) and from peer-tutor and peer-tutor-rehearsal.
export const SEEDABLE_DATABASE_PREFIX = 'peer-tutor-next-dev';

export class SeedRefusedError extends Error {}

export type SeedResult = {
  database: string;
  counts: Record<string, number>;
};

const isWeekend = (dateOnly: string) => ['Saturday', 'Sunday'].includes(weekdayOf(dateOnly));

// The school day `offset` school days from today (negative is in the past), skipping
// weekends, as "YYYY-MM-DD". Holidays aren't skipped.
function schoolDay(offset: number, today = todayInSchoolZone()): string {
  let day = today;
  const step = offset < 0 ? -1 : 1;
  for (let left = Math.abs(offset); left > 0; ) {
    day = addDays(day, step);
    if (!isWeekend(day)) left--;
  }
  return day;
}

const dateOf = (dateOnly: string) => parseDateOnly(dateOnly)!;

// Attendance for each lunch period over the last 10 school days: every tutor scheduled
// that day is marked (mostly present, some tardy or absent), an absence is made up two
// school days later when the tutor isn't scheduled then, and on the latest day one tutor
// makes up ahead of a planned absence (a future makeup).
function buildAttendance(tutorDocs: TutorDocument[], now: Date): AttendanceDocument[] {
  const active = tutorDocs.filter((tutor) => tutor.isActive);
  const days = Array.from({ length: 10 }, (_, i) => schoolDay(i - 10)); // oldest first
  const records = new Map<string, AttendanceDocument>();
  const recordFor = (day: string, lunchPeriod: (typeof LUNCH_PERIODS)[number]) => {
    const key = `${day} ${lunchPeriod}`;
    let record = records.get(key);
    if (!record) {
      record = {
        _id: new ObjectId(),
        date: dateOf(day),
        lunchPeriod,
        entries: [],
        createdAt: now,
        updatedAt: now,
      };
      records.set(key, record);
    }
    return record;
  };
  const entryFor = (tutor: TutorDocument, status: AttendanceStatus): AttendanceEntry => ({
    _id: new ObjectId(),
    tutorId: tutor._id,
    studentId: tutor.studentId,
    firstName: tutor.firstName,
    lastName: tutor.lastName,
    email: tutor.email,
    status,
    futureMakeup: false,
    futureAbsenceDate: null,
  });
  const scheduled = (tutor: TutorDocument, day: string) =>
    tutor.daysAvailable.some((weekday) => weekday === weekdayOf(day));

  days.forEach((day, dayIndex) => {
    active.forEach((tutor, tutorIndex) => {
      if (!scheduled(tutor, day)) return;
      const n = (dayIndex * 7 + tutorIndex * 3) % 10;
      const status: AttendanceStatus = n === 0 ? 'absent' : n === 1 ? 'tardy' : 'present';
      recordFor(day, tutor.lunchPeriod).entries.push(entryFor(tutor, status));
      const makeupDay = days[dayIndex + 2];
      if (status === 'absent' && makeupDay && !scheduled(tutor, makeupDay)) {
        recordFor(makeupDay, tutor.lunchPeriod).entries.push(entryFor(tutor, 'makeup'));
      }
    });
  });

  // A future makeup on the latest day, by the first active tutor not scheduled then.
  const latest = days[days.length - 1];
  const early = active.find((tutor) => !scheduled(tutor, latest));
  if (early) {
    recordFor(latest, early.lunchPeriod).entries.push({
      ...entryFor(early, 'makeup'),
      futureMakeup: true,
      futureAbsenceDate: dateOf(schoolDay(3)),
    });
  }

  const result = [...records.values()].filter((record) => record.entries.length > 0);
  const statuses = new Set(result.flatMap((record) => record.entries.map((e) => e.status)));
  for (const status of ATTENDANCE_STATUSES) {
    if (!statuses.has(status)) throw new Error(`The placeholder attendance has no "${status}".`);
  }
  return result;
}

// Replace the placeholder data in the database named in MONGODB_URI. Users are kept,
// except the placeholder people (@example.com), so your own user and role survive.
// `developerEmail` creates or updates that person's user with the developer role.
export async function seedDatabase(options: { developerEmail?: string } = {}): Promise<SeedResult> {
  const db = await getDb();
  if (!db.databaseName.startsWith(SEEDABLE_DATABASE_PREFIX)) {
    throw new SeedRefusedError(
      `The seed only changes databases whose names start with "${SEEDABLE_DATABASE_PREFIX}", ` +
        `and MONGODB_URI names "${db.databaseName}". Nothing was changed. Put your own ` +
        `development database in MONGODB_URI, e.g. .../${SEEDABLE_DATABASE_PREFIX}-yourname?...`,
    );
  }

  const now = new Date();
  const today = todayInSchoolZone();

  const tutorDocs: TutorDocument[] = tutors.map((tutor) => ({
    _id: new ObjectId(tutor._id),
    email: tutor.email,
    studentId: tutor.studentId,
    firstName: tutor.firstName,
    lastName: tutor.lastName,
    grade: tutor.grade,
    returning: tutor.returning,
    lunchPeriod: tutor.lunchPeriod,
    daysAvailable: tutor.daysAvailable,
    classes: tutor.classes,
    isActive: tutor.isActive,
    pastSessionCount: tutor.pastSessionCount,
    daysMissedAdjustment: 0,
    createdAt: now,
    updatedAt: now,
  }));
  const tutorsById = new Map(tutorDocs.map((tutor) => [tutor._id.toString(), tutor]));

  const userDocs: UserDocument[] = [
    ...tutors.map((tutor) => ({
      email: tutor.email,
      name: `${tutor.firstName} ${tutor.lastName}`,
      role: tutor.role,
    })),
    ...staff,
  ].map((person) => ({
    _id: new ObjectId(),
    ...person,
    googleId: null,
    createdAt: now,
    lastSignInAt: null,
  }));

  const requestDocs: TutoringRequestDocument[] = requests.map((request) => {
    const tutee = tutees[request.tutee];
    const tutor = request.tutorId ? tutorsById.get(request.tutorId)! : null;
    const preferredDate = dateOf(schoolDay(request.schoolDaysFromToday, today));
    const createdAt = new Date(Math.min(now.getTime(), preferredDate.getTime() - 3 * 86400000));
    return {
      _id: new ObjectId(request._id),
      studentEmail: tutee.email,
      studentFirstName: tutee.firstName,
      studentLastName: tutee.lastName,
      studentNumber: tutee.studentNumber,
      studentGrade: tutee.grade,
      subject: request.subject,
      className: request.className,
      topic: request.topic,
      preferredDate,
      preferredPeriod: request.preferredPeriod,
      notes: request.notes,
      status: request.status,
      tutorId: tutor ? tutor._id : null,
      tutorName: tutor ? `${tutor.firstName} ${tutor.lastName}` : null,
      tutorEmail: tutor ? tutor.email : null,
      responseMessage: request.responseMessage,
      respondedAt: tutor ? createdAt : null,
      createdAt,
      updatedAt: createdAt,
    };
  });

  const sessionDocs: TutoringSessionDocument[] = sessions.map((session, i) => {
    const tutor = tutorsById.get(session.tutorId)!;
    const tutee = tutees[session.tutee];
    const department = session.department as Department;
    const teachers = COURSES[department].teachers;
    const date = dateOf(schoolDay(session.schoolDaysFromToday, today));
    return {
      _id: new ObjectId(session._id),
      tutorId: tutor._id,
      tutorName: lastFirst(tutor.firstName, tutor.lastName),
      tuteeName: lastFirst(tutee.firstName, tutee.lastName),
      date,
      period: session.period,
      teacher: teachers[i % teachers.length],
      department,
      className: session.className,
      focus: session.focus,
      workAccomplished: session.workAccomplished,
      isMakeup: session.isMakeup,
      requestId: session.requestId ? new ObjectId(session.requestId) : null,
      createdAt: new Date(Math.min(now.getTime(), date.getTime() + 8 * 3600000)),
    };
  });

  const attendanceDocs = buildAttendance(tutorDocs, now);

  await ensureIndexes(db);
  const [
    usersCollection,
    tutorsCollection,
    sessionsCollection,
    requestsCollection,
    attendanceCollection,
    settingsCollection,
  ] = await Promise.all([
    getUsersCollection(),
    getTutorsCollection(),
    getTutoringSessionsCollection(),
    getTutoringRequestsCollection(),
    getAttendanceCollection(),
    getSettingsCollection(),
  ]);

  // Start from a clean slate so the seed is safe to run repeatedly. Real users are kept.
  const escapedDomain = PLACEHOLDER_EMAIL_DOMAIN.replace(/\./g, '\\.');
  await Promise.all([
    usersCollection.deleteMany({ email: { $regex: `@${escapedDomain}$` } }),
    tutorsCollection.deleteMany({}),
    sessionsCollection.deleteMany({}),
    requestsCollection.deleteMany({}),
    attendanceCollection.deleteMany({}),
    settingsCollection.deleteMany({}),
  ]);

  await Promise.all([
    usersCollection.insertMany(userDocs),
    tutorsCollection.insertMany(tutorDocs),
    sessionsCollection.insertMany(sessionDocs),
    requestsCollection.insertMany(requestDocs),
    attendanceCollection.insertMany(attendanceDocs),
    settingsCollection.insertOne({ _id: 'attendance', semesterStart: dateOf(addDays(today, -30)) }),
  ]);

  if (options.developerEmail) {
    const email = options.developerEmail.trim().toLowerCase();
    await usersCollection.updateOne(
      { email },
      {
        $set: { role: 'developer' },
        $setOnInsert: { name: email.split('@')[0], googleId: null, createdAt: now, lastSignInAt: null },
      },
      { upsert: true },
    );
  }

  return {
    database: db.databaseName,
    counts: {
      users: userDocs.length,
      tutors: tutorDocs.length,
      tutoringSessions: sessionDocs.length,
      tutoringRequests: requestDocs.length,
      attendance: attendanceDocs.length,
      attendanceEntries: attendanceDocs.reduce((sum, record) => sum + record.entries.length, 0),
    },
  };
}
