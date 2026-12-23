// MongoDB document types and typed collection getters.
// These are the shapes actually stored in MongoDB (ObjectId, Date). The data functions in
// app/lib/data/ convert them to the UI types in definitions.ts, so raw documents never
// reach a component. See docs/next-port/data-model.md for what each field means.
import { ClientSession, Db, ObjectId } from 'mongodb';
import client from '@/app/lib/mongodb';
import { Role } from '@/app/lib/roles';
import { Grade, LunchPeriod, Weekday } from '@/app/lib/courses';
import { AttendanceStatus } from '@/app/lib/attendance';
import { RequestStatus } from '@/app/lib/definitions';

// One per person who has signed in or been given a role. Every role lives here.
export type UserDocument = {
  _id: ObjectId;
  email: string; // lowercased; unique
  name: string;
  role: Role;
  googleId: string | null; // set at sign-in
  createdAt: Date;
  lastSignInAt: Date | null; // null until the person first signs in
};

// The program's roster: who tutors, when, and in what. It says nothing about access.
export type TutorDocument = {
  _id: ObjectId;
  email: string; // lowercased; unique; matches users.email
  studentId: number; // unique
  firstName: string;
  lastName: string;
  grade: Grade;
  returning: boolean;
  lunchPeriod: LunchPeriod;
  daysAvailable: Weekday[];
  classes: string[]; // names from ALL_CLASSES
  isActive: boolean;
  pastSessionCount: number; // sessions from before the site
  daysMissedAdjustment: number; // set by the migration; cleared by "Start a new semester"
  createdAt: Date;
  updatedAt: Date;
};

export type TutoringSessionDocument = {
  _id: ObjectId;
  tutorId: ObjectId | null; // null only for legacy sessions the migration couldn't link
  tutorName: string; // "Last, First" when logged (kept if the tutor is deleted)
  tuteeName: string; // "Last, First"
  date: Date; // calendar date at 12:00 UTC
  period: string; // SESSION_PERIODS for new sessions
  teacher: string;
  department: string;
  className: string;
  focus: string;
  workAccomplished: string;
  isMakeup: boolean;
  requestId: ObjectId | null; // the request this session completed
  createdAt: Date;
};

export type TutoringRequestDocument = {
  _id: ObjectId;
  studentEmail: string; // lowercased; the account that asked
  studentFirstName: string;
  studentLastName: string;
  studentNumber: string;
  studentGrade: string;
  subject: string; // a COURSES key
  className: string;
  topic: string;
  preferredDate: Date; // calendar date at 12:00 UTC
  preferredPeriod: LunchPeriod;
  notes: string;
  status: RequestStatus;
  tutorId: ObjectId | null; // set when a tutor claims it
  tutorName: string | null; // "First Last"
  tutorEmail: string | null;
  responseMessage: string;
  respondedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type AttendanceEntry = {
  _id: ObjectId;
  tutorId: ObjectId | null; // null only for legacy entries whose student ID matched no tutor
  studentId: number;
  firstName: string;
  lastName: string;
  email: string;
  status: AttendanceStatus;
  futureMakeup: boolean; // a makeup done ahead of a planned absence
  futureAbsenceDate: Date | null; // calendar date at 12:00 UTC
};

// One per school day and lunch period.
export type AttendanceDocument = {
  _id: ObjectId;
  date: Date; // calendar date at 12:00 UTC
  lunchPeriod: LunchPeriod;
  entries: AttendanceEntry[];
  createdAt: Date;
  updatedAt: Date;
};

export type SettingsDocument = {
  _id: 'attendance';
  semesterStart: Date; // calendar date at 12:00 UTC; days missed count from here
};

// Connect (safe to call repeatedly) and return the database named in MONGODB_URI.
export async function getDb(): Promise<Db> {
  await client.connect();
  return client.db();
}

export async function getUsersCollection() {
  return (await getDb()).collection<UserDocument>('users');
}

export async function getTutorsCollection() {
  return (await getDb()).collection<TutorDocument>('tutors');
}

export async function getTutoringSessionsCollection() {
  return (await getDb()).collection<TutoringSessionDocument>('tutoringSessions');
}

export async function getTutoringRequestsCollection() {
  return (await getDb()).collection<TutoringRequestDocument>('tutoringRequests');
}

export async function getAttendanceCollection() {
  return (await getDb()).collection<AttendanceDocument>('attendance');
}

export async function getSettingsCollection() {
  return (await getDb()).collection<SettingsDocument>('settings');
}

// Run several writes as one transaction: either all of them happen or none do. Pass
// `{ session }` to every database call inside `work`.
export async function withTransaction<T>(work: (session: ClientSession) => Promise<T>): Promise<T> {
  await client.connect();
  const session = client.startSession();
  try {
    return await session.withTransaction(() => work(session));
  } finally {
    await session.endSession();
  }
}

// Turn an id from a URL or a form into an ObjectId. Returns null for anything that isn't
// a 24-character hex string, so pages can call notFound() instead of crashing on a bad id.
export function toObjectId(id: string): ObjectId | null {
  return /^[0-9a-f]{24}$/i.test(id) ? new ObjectId(id) : null;
}

// Create every index the app relies on (see "Indexes" in docs/next-port/data-model.md).
// Safe to run again. /seed and the migration script call it; pass a database to index one
// other than MONGODB_URI's.
export async function ensureIndexes(db?: Db) {
  const target = db ?? (await getDb());
  await Promise.all([
    target.collection('users').createIndex({ email: 1 }, { unique: true }),
    target.collection('tutors').createIndex({ email: 1 }, { unique: true }),
    target.collection('tutors').createIndex({ studentId: 1 }, { unique: true }),
    target.collection('tutors').createIndex({ classes: 1 }),
    target.collection('tutoringSessions').createIndex({ tutorId: 1, date: -1 }),
    target.collection('tutoringSessions').createIndex({ date: -1 }),
    target
      .collection('tutoringRequests')
      .createIndex({ status: 1, className: 1, preferredDate: 1 }),
    target.collection('tutoringRequests').createIndex({ tutorId: 1, status: 1 }),
    target.collection('tutoringRequests').createIndex({ studentEmail: 1 }),
    target.collection('attendance').createIndex({ date: 1, lunchPeriod: 1 }, { unique: true }),
    target.collection('attendance').createIndex({ 'entries.tutorId': 1, date: 1 }),
  ]);
}
