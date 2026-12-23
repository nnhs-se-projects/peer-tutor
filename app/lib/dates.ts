// The one rule for calendar dates (a session's date, a request's preferred date, an
// attendance day, the semester start): they are stored as a Date at 12:00 UTC of that
// day and always formatted in UTC, so they never shift to the day before. "Today" is
// always worked out in the school's time zone, never from the server's clock settings.
// No server code here, so client components can import it too.

export const SCHOOL_TIME_ZONE = 'America/Chicago';

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// "2027-01-12" -> that day at 12:00 UTC. Null for anything that isn't a real date
// (2027-02-30 included).
export function parseDateOnly(value: unknown): Date | null {
  if (typeof value !== 'string' || !DATE_ONLY_PATTERN.test(value)) return null;
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(date.getTime()) || !date.toISOString().startsWith(value)) return null;
  return date;
}

// A stored calendar date (or its ISO string) -> "2027-01-12".
export function toDateOnlyString(value: Date | string): string {
  return new Date(value).toISOString().slice(0, 10);
}

// Format a stored calendar date without shifting it, e.g. "1/12/2027" by default, as the
// legacy pages showed dates.
export function formatDateOnly(
  value: Date | string | null | undefined,
  options: Intl.DateTimeFormatOptions = {},
): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { timeZone: 'UTC', ...options });
}

// Today's date in Chicago, as "2027-01-12".
export function todayInSchoolZone(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: SCHOOL_TIME_ZONE }).format(now);
}

// Today's weekday in Chicago, e.g. "Monday".
export function weekdayInSchoolZone(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: SCHOOL_TIME_ZONE }).format(
    now,
  );
}

// "2027-01-12" plus a number of days (negative goes back), as "YYYY-MM-DD".
export function addDays(dateOnly: string, days: number): string {
  const date = parseDateOnly(dateOnly);
  if (!date) throw new Error(`Not a date: ${dateOnly}`);
  date.setUTCDate(date.getUTCDate() + days);
  return toDateOnlyString(date);
}

// The weekday of a "YYYY-MM-DD" date, e.g. "Tuesday".
export function weekdayOf(dateOnly: string): string {
  const date = parseDateOnly(dateOnly);
  if (!date) throw new Error(`Not a date: ${dateOnly}`);
  return date.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
}
