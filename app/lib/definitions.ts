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
