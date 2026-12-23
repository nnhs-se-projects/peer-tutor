// The serializable types that pages and components receive: ids are strings and dates
// are ISO strings. The data functions in app/lib/data/ build them from the document types
// in db.ts. Shared value types (Role, LunchPeriod, Weekday, AttendanceStatus) come from
// roles.ts, courses.ts and attendance.ts.
import { Role } from '@/app/lib/roles';
import { Grade, LunchPeriod, Weekday } from '@/app/lib/courses';
import { AttendanceStatus } from '@/app/lib/attendance';

export const REQUEST_STATUSES = ['pending', 'accepted', 'completed', 'declined'] as const;
// 'declined' only appears on legacy records.
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export type User = {
  _id: string;
  email: string;
  name: string;
  role: Role;
};

export type Tutor = {
  _id: string;
  email: string;
  studentId: number;
  firstName: string;
  lastName: string;
  grade: Grade;
  returning: boolean;
  lunchPeriod: LunchPeriod;
  daysAvailable: Weekday[];
  classes: string[];
  isActive: boolean;
  pastSessionCount: number;
};

// A number for each tutor, keyed by the tutor's _id (total sessions, days missed).
export type CountsByTutor = Record<string, number>;

export type LeaderboardEntry = {
  tutorId: string;
  firstName: string;
  lastName: string;
  totalSessions: number;
};

// What "Find a tutor" shows about each tutor.
export type TutorSummary = {
  _id: string;
  firstName: string;
  lastName: string;
  grade: Grade;
  lunchPeriod: LunchPeriod;
  daysAvailable: Weekday[];
};

export type TutoringRequest = {
  _id: string;
  studentFirstName: string;
  studentLastName: string;
  subject: string;
  className: string;
  topic: string;
  preferredDate: string; // "YYYY-MM-DD"
  preferredPeriod: LunchPeriod;
  notes: string;
  status: RequestStatus;
  tutorName: string | null;
  createdAt: string; // ISO
};

// A session in a tutor's history.
export type TutoringSession = {
  _id: string;
  date: string; // "YYYY-MM-DD"
  department: string;
  className: string;
  tuteeName: string;
  period: string;
};

// What a form's action returns to useActionState (the journal's State): an error for each
// field, a message for the whole form, and whether it worked.
export type FormState = {
  errors?: Record<string, string[] | undefined>;
  message?: string | null;
  ok?: boolean;
  // What was submitted, so a form that comes back with errors can show it again (React
  // resets a form after its action runs).
  values?: Record<string, string | string[]>;
  // A page the message refers to, e.g. the tutor who already has that ID.
  link?: { href: string; label: string };
};

// The submitted fields of a form, for FormState.values. Fields that can repeat (checkboxes)
// come back as lists.
export function formValues(formData: FormData, lists: string[] = []): Record<string, string | string[]> {
  const values: Record<string, string | string[]> = {};
  for (const key of new Set(formData.keys())) {
    if (key.startsWith('$ACTION')) continue;
    values[key] = lists.includes(key) ? formData.getAll(key).map(String) : String(formData.get(key) ?? '');
  }
  return values;
}

// A tutor as the attendance form needs them.
export type AttendanceTutor = {
  _id: string;
  firstName: string;
  lastName: string;
  lunchPeriod: LunchPeriod;
  daysAvailable: Weekday[];
  daysMissed: number;
};

export type AttendanceEntryView = {
  _id: string;
  tutorId: string | null;
  studentId: number;
  firstName: string;
  lastName: string;
  email: string;
  status: AttendanceStatus;
  futureMakeup: boolean;
  futureAbsenceDate: string | null; // "YYYY-MM-DD"
};

// One day and lunch period's attendance.
export type AttendanceRecord = {
  _id: string;
  date: string; // "YYYY-MM-DD"
  lunchPeriod: LunchPeriod;
  entries: AttendanceEntryView[];
};

// A tutor on the absence-notices list.
export type TutorAbsence = {
  _id: string;
  name: string;
  email: string;
  daysMissed: number;
};

// A tutor in the "message tutors" list.
export type TutorContact = {
  _id: string;
  name: string;
  email: string;
  lunchPeriod: LunchPeriod;
  classes: string[];
};

// What sending emails reports back: who was reached, and who wasn't and why.
export type SendResult = {
  ok?: boolean;
  message?: string | null;
  sent?: string[];
  failed?: { name: string; reason: string }[];
  errors?: Record<string, string[] | undefined>;
};

// A row of the tutor table.
export type TutorTableRow = Tutor & { totalSessions: number; daysMissed: number };

// A row of the session table (and the admin home's recent sessions).
export type SessionRow = {
  _id: string;
  date: string; // "YYYY-MM-DD"
  tuteeName: string;
  tutorName: string;
  period: string;
  teacher: string;
  department: string;
  className: string;
  focus: string; // the label
  workAccomplished: string;
  isMakeup: boolean;
};

// A row of the admin requests page.
export type RequestRow = TutoringRequest & { studentEmail: string };

// A row of the User roles page.
export type UserRow = User & {
  tutorStatus: 'Active' | 'Inactive' | null; // null: not a tutor
  lastSignInAt: string | null; // ISO
};
