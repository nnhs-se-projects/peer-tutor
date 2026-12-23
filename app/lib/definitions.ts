// The serializable types that pages and components receive: ids are strings and dates
// are ISO strings. The data functions in app/lib/data/ build them from the document types
// in db.ts. Shared value types (Role, LunchPeriod, Weekday, AttendanceStatus) come from
// roles.ts, courses.ts and attendance.ts.
import { Role } from '@/app/lib/roles';
import { Grade, LunchPeriod, Weekday } from '@/app/lib/courses';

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
