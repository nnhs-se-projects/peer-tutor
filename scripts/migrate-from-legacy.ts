// Copy the legacy Express app's database into the new app's schema, in a NEW database.
// See "Migration script" in docs/next-port/data-model.md for every rule it follows.
//
//   npx tsx scripts/migrate-from-legacy.ts --from test --to peer-tutor-rehearsal \
//       --semester-start 2027-01-05 --developer you@naperville203.org \
//       [--dry-run] [--force] [--verbose]
//
// - It reads MONGODB_URI for the cluster (.env.production.local on a server, .env.local on
//   a laptop); --from and --to name databases on it. If the legacy database is on another
//   cluster, put that connection string in LEGACY_MONGODB_URI.
// - It never writes to --from: it only reads, so it is safe while the legacy app runs.
// - --semester-start: days missed count from this date ("YYYY-MM-DD"). They come only from the
//   attendance records; the report lists every tutor whose number differs from legacy's counter.
// - --developer: gives that person the developer role (legacy's DEVELOPER_EMAILS). Repeat
//   it for each developer.
// - --dry-run converts everything and prints the report, but writes nothing.
// - Without --force it refuses to write into a --to that already has the new collections;
//   with it, they are emptied first. Each run rebuilds --to from the current legacy data.
// - The report names records by _id and holds no names or emails; --verbose adds them.
import { Db, MongoClient, ObjectId } from 'mongodb';
import type {
  AttendanceDocument,
  AttendanceEntry,
  SettingsDocument,
  TutorDocument,
  TutoringRequestDocument,
  TutoringSessionDocument,
  UserDocument,
} from '@/app/lib/db';
import { defaultRoleForEmail, isRole, Role, ROLES } from '@/app/lib/roles';
import { Grade, LunchPeriod, normalizeClassName, Weekday, WEEKDAYS } from '@/app/lib/courses';
import { AttendanceStatus, isAttendanceStatus, statusWeight } from '@/app/lib/attendance';
import { REQUEST_STATUSES, RequestStatus } from '@/app/lib/definitions';
import { parseDateOnly } from '@/app/lib/dates';
import { lastFirst } from '@/app/lib/utils';
import { loadEnv } from './load-env';

// ---------------------------------------------------------------------------------------
// Legacy document shapes, as Mongoose wrote them. Every field is optional, because old
// documents don't always match the legacy schema.

type LegacyTutor = {
  _id: ObjectId;
  role?: string;
  isActive?: boolean;
  tutorFirstName?: string;
  tutorLastName?: string;
  tutorID?: number | string;
  email?: string;
  grade?: number | string;
  returning?: boolean;
  lunchPeriod?: number | string;
  daysAvailable?: string[];
  classes?: string[];
  attendance?: number;
  sessionHistory?: ObjectId[];
  pastSessionCount?: number;
};

type LegacyTeacher = {
  _id: ObjectId;
  email?: string;
  teacherFirstName?: string;
  teacherLastName?: string;
  admin?: boolean;
};

type LegacySession = {
  _id: ObjectId;
  sessionDate?: Date;
  tuteeName?: string;
  tutorName?: string;
  sessionPeriod?: string;
  teacher?: string;
  department?: string;
  class?: string;
  focusOfSession?: string;
  workAccomplished?: string;
  isMakeup?: boolean;
  tutorId?: ObjectId;
  tutorFirstName?: string;
  tutorLastName?: string;
  tuteeFirstName?: string;
  tuteeLastName?: string;
  subject?: string;
  tutorID?: string;
};

type LegacyRequest = {
  _id: ObjectId;
  studentEmail?: string;
  studentFirstName?: string;
  studentLastName?: string;
  studentID?: string;
  studentGrade?: string;
  tutorId?: ObjectId;
  tutorName?: string;
  tutorEmail?: string;
  requestType?: string;
  subject?: string;
  class?: string;
  topic?: string;
  preferredDate?: Date;
  preferredPeriod?: string | number;
  additionalNotes?: string;
  status?: string;
  responseMessage?: string;
  respondedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
};

type LegacyAttendance = {
  _id: ObjectId;
  date?: Date;
  lunchPeriod?: number | string;
  tutors?: {
    _id?: ObjectId;
    tutorId?: number | string; // the tutor's student ID
    tutorFirstName?: string;
    tutorLastName?: string;
    email?: string;
    status?: string;
    futureMakeup?: boolean;
    futureAbsenceDate?: Date;
  }[];
  createdAt?: Date;
  updatedAt?: Date;
};

// The legacy collections this script reads. Any other collection is reported, not copied.
const LEGACY_COLLECTIONS = ['tutors', 'teachers', 'sessions', 'tutoringrequests', 'attendances'];
// The new collections it writes.
const NEW_COLLECTIONS = ['users', 'tutors', 'tutoringSessions', 'tutoringRequests', 'attendance', 'settings'];

const HOUR_MS = 60 * 60 * 1000;

// ---------------------------------------------------------------------------------------
// Command line

type Options = {
  from: string;
  to: string;
  semesterStart: Date;
  developers: string[];
  dryRun: boolean;
  force: boolean;
  verbose: boolean;
};

const USAGE =
  'Usage: npx tsx scripts/migrate-from-legacy.ts --from <legacy db> --to <new db> ' +
  '--semester-start YYYY-MM-DD [--developer <email>]... [--dry-run] [--force] [--verbose]';

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function parseArgs(argv: string[]): Options {
  let from = '';
  let to = '';
  let semesterStart = '';
  const developers: string[] = [];
  const flags = { dryRun: false, force: false, verbose: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--from') from = argv[++i] ?? '';
    else if (arg === '--to') to = argv[++i] ?? '';
    else if (arg === '--semester-start') semesterStart = argv[++i] ?? '';
    else if (arg === '--developer') developers.push(argv[++i] ?? '');
    else if (arg === '--dry-run') flags.dryRun = true;
    else if (arg === '--force') flags.force = true;
    else if (arg === '--verbose') flags.verbose = true;
    else fail(`Unknown option "${arg}".\n${USAGE}`);
  }
  if (!from || !to) fail(USAGE);
  const start = parseDateOnly(semesterStart);
  if (!start) fail(`--semester-start must be a date like 2027-01-05.\n${USAGE}`);
  for (const email of developers) {
    if (!email.includes('@')) fail(`--developer needs an email address, not "${email}".`);
  }
  if (to === 'test') fail('--to is "test", the legacy database. Choose a new database.');
  return { from, to, semesterStart: start, developers: developers.map(normalizeEmail), ...flags };
}

// ---------------------------------------------------------------------------------------
// The report: everything the script had to guess about, fix or skip, grouped by kind.

const blocking: string[] = [];
const notes = new Map<string, string[]>();
function note(kind: string, detail: string) {
  const list = notes.get(kind) ?? [];
  list.push(detail);
  notes.set(kind, list);
}

function printList(lines: string[], verbose: boolean, indent = '      ') {
  const shown = verbose ? lines : lines.slice(0, 12);
  for (const line of shown) console.log(`${indent}${line}`);
  if (shown.length < lines.length) console.log(`${indent}… and ${lines.length - shown.length} more`);
}

// ---------------------------------------------------------------------------------------
// Conversions

function normalizeEmail(value: unknown): string {
  return String(value ?? '').trim().toLowerCase();
}

function asDate(value: unknown): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'string' || typeof value === 'number') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

// The same UTC calendar day, at 12:00 UTC: the one date rule.
function noonOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12));
}

const isNoonUtc = (date: Date) => date.getTime() === noonOfUtcDay(date).getTime();
const ymd = (date: Date) => date.toISOString().slice(0, 10);

// "Last, First" when both parts exist, as legacy formatSession() did.
function legacyName(last: unknown, first: unknown): string {
  return last && first ? `${String(last).trim()}, ${String(first).trim()}` : '';
}

function convertClasses(names: unknown, where: string): string[] {
  const result: string[] = [];
  for (const raw of Array.isArray(names) ? names : []) {
    const name = String(raw).trim().replace(/\s+/g, ' ');
    if (!name) continue;
    const known = normalizeClassName(name);
    if (!known) note('class names not in the catalog (kept as they are)', `${where}: "${name}"`);
    const value = known ?? name;
    if (!result.includes(value)) result.push(value);
  }
  return result;
}

function convertClassName(raw: unknown, where: string): string {
  const name = String(raw ?? '').trim().replace(/\s+/g, ' ');
  const known = normalizeClassName(name);
  if (!known && name) note('class names not in the catalog (kept as they are)', `${where}: "${name}"`);
  return known ?? name;
}

// ---------------------------------------------------------------------------------------

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const envFile = loadEnv();
  const targetUri = process.env.MONGODB_URI;
  if (!targetUri) fail(`MONGODB_URI is not set (looked in ${envFile}).`);
  const sourceUri = process.env.LEGACY_MONGODB_URI || targetUri;
  if (sourceUri === targetUri && options.from === options.to) {
    fail('--from and --to are the same database.');
  }

  // Imported after the settings are loaded, because the app's MongoDB client reads
  // MONGODB_URI as soon as it loads.
  const { ensureIndexes } = await import('@/app/lib/db');
  const { countSessionsByTutor } = await import('@/app/lib/data/sessions');
  const { countDaysMissedByTutor } = await import('@/app/lib/data/attendance');

  const targetClient = new MongoClient(targetUri);
  const sourceClient = sourceUri === targetUri ? targetClient : new MongoClient(sourceUri);
  await targetClient.connect();
  if (sourceClient !== targetClient) await sourceClient.connect();
  try {
    const source = sourceClient.db(options.from);
    const target = targetClient.db(options.to);
    const now = new Date();
    const v = options.verbose;

    console.log(`Migrating "${options.from}" → "${options.to}"${options.dryRun ? ' (dry run: nothing is written)' : ''}`);
    console.log(`Semester start: ${ymd(options.semesterStart)}`);

    // -------------------------------------------------------------------------------------
    // Read everything from the legacy database. Nothing is ever written to it.

    const sourceNames = (await source.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name);
    if (!sourceNames.includes('tutors')) {
      fail(`"${options.from}" has no tutors collection, so it isn't the legacy database.`);
    }
    const notMigrated: string[] = [];
    for (const name of sourceNames.filter((n) => !LEGACY_COLLECTIONS.includes(n)).sort()) {
      notMigrated.push(`${name}: ${await source.collection(name).countDocuments()} documents`);
    }
    const read = <T,>(name: string) =>
      source.collection(name).find({}).sort({ _id: 1 }).toArray() as Promise<T[]>;
    const [legacyTutors, legacyTeachers, legacySessions, legacyRequests, legacyAttendance] = await Promise.all([
      read<LegacyTutor>('tutors'),
      read<LegacyTeacher>('teachers'),
      read<LegacySession>('sessions'),
      read<LegacyRequest>('tutoringrequests'),
      read<LegacyAttendance>('attendances'),
    ]);

    // A tutor's label in the report: its _id, plus its name and email with --verbose.
    const label = (tutor: LegacyTutor) =>
      v
        ? `${tutor._id} (${String(tutor.tutorFirstName ?? '').trim()} ${String(tutor.tutorLastName ?? '').trim()}, ${normalizeEmail(tutor.email)})`
        : tutor._id.toString();

    // -------------------------------------------------------------------------------------
    // Blocking problems: two tutors with the same email or student ID, or a tutor without
    // one. The unique indexes can't store them, so they must be fixed in the legacy data.

    const byEmail = new Map<string, LegacyTutor[]>();
    const byStudentId = new Map<number, LegacyTutor[]>();
    for (const tutor of legacyTutors) {
      const email = normalizeEmail(tutor.email);
      const studentId = Number(tutor.tutorID);
      if (!email) blocking.push(`tutor ${label(tutor)} has no email`);
      else byEmail.set(email, [...(byEmail.get(email) ?? []), tutor]);
      if (!Number.isInteger(studentId) || studentId <= 0) {
        blocking.push(`tutor ${label(tutor)} has no valid student ID ("${tutor.tutorID ?? ''}")`);
      } else byStudentId.set(studentId, [...(byStudentId.get(studentId) ?? []), tutor]);
    }
    for (const [email, group] of byEmail) {
      if (group.length > 1) {
        blocking.push(`tutors ${group.map(label).join(' and ')} have the same email${v ? ` (${email})` : ''} once lowercased`);
      }
    }
    for (const [studentId, group] of byStudentId) {
      if (group.length > 1) {
        blocking.push(`tutors ${group.map(label).join(' and ')} have the same student ID${v ? ` (${studentId})` : ''}`);
      }
    }

    const legacyTutorsById = new Map(legacyTutors.map((t) => [t._id.toString(), t]));
    const tutorIdByStudentId = new Map<number, ObjectId>();
    for (const [studentId, group] of byStudentId) tutorIdByStudentId.set(studentId, group[0]._id);

    // -------------------------------------------------------------------------------------
    // Sessions, linked to their tutor by _id

    const legacySessionIds = new Set(legacySessions.map((s) => s._id.toString()));
    const historyOwner = new Map<string, ObjectId>(); // session id -> the first tutor listing it
    for (const tutor of legacyTutors) {
      for (const sessionId of tutor.sessionHistory ?? []) {
        const key = String(sessionId);
        if (!legacySessionIds.has(key)) {
          note('session histories listing a deleted session (still counted, through pastSessionCount)', `tutor ${label(tutor)} → session ${key}`);
          continue;
        }
        const owner = historyOwner.get(key);
        if (!owner) historyOwner.set(key, tutor._id);
        else if (!owner.equals(tutor._id)) {
          note('sessions listed by two tutors (the first keeps it)', `session ${key}: tutor ${owner} and tutor ${label(tutor)}`);
        }
      }
    }

    const sessions: TutoringSessionDocument[] = [];
    let sessionDatesNotAtNoon = 0;
    for (const legacy of legacySessions) {
      const id = legacy._id.toString();
      // Legacy credited a session to a tutor only through the tutor's sessionHistory: the
      // leaderboard counted it, and the tutor's attendance page listed it. Linking only
      // through the history keeps every total and every tutor's list the same.
      const tutorId: ObjectId | null = historyOwner.get(id) ?? null;
      const named =
        (legacy.tutorId && legacyTutorsById.has(String(legacy.tutorId)) ? legacy.tutorId : null) ??
        (legacy.tutorID ? (tutorIdByStudentId.get(Number(legacy.tutorID)) ?? null) : null);
      if (tutorId && named && !tutorId.equals(named)) {
        note('sessions that name a different tutor than the history listing them (the history wins)', `session ${id} → tutor ${tutorId}, names tutor ${named}`);
      } else if (!tutorId && named) {
        note('sessions that name a tutor but are in no history (left unlinked: legacy counted and listed them for no one)', `session ${id} names tutor ${named}`);
      } else if (!tutorId) {
        note('sessions in no history that name no tutor (kept, unlinked)', `session ${id}`);
      }

      const date = asDate(legacy.sessionDate);
      if (!date) {
        note('sessions without a valid date (skipped)', `session ${id}`);
        continue;
      }
      if (!isNoonUtc(date)) sessionDatesNotAtNoon++;

      const tutor = tutorId ? legacyTutorsById.get(tutorId.toString()) : undefined;
      const tutorName =
        legacy.tutorName ||
        legacyName(legacy.tutorLastName, legacy.tutorFirstName) ||
        (tutor ? lastFirst(String(tutor.tutorFirstName ?? '').trim(), String(tutor.tutorLastName ?? '').trim()) : '');
      const tuteeName = legacy.tuteeName || legacyName(legacy.tuteeLastName, legacy.tuteeFirstName);
      if (!tuteeName) note('sessions without a tutee name', `session ${id}`);

      sessions.push({
        _id: legacy._id,
        tutorId,
        tutorName,
        tuteeName,
        date: noonOfUtcDay(date),
        period: String(legacy.sessionPeriod ?? ''),
        teacher: String(legacy.teacher ?? ''),
        department: String(legacy.department || legacy.subject || ''),
        className: convertClassName(legacy.class, `session ${id}`),
        focus: String(legacy.focusOfSession ?? ''),
        workAccomplished: String(legacy.workAccomplished ?? ''),
        isMakeup: Boolean(legacy.isMakeup),
        requestId: null,
        createdAt: legacy._id.getTimestamp(),
      });
    }
    if (sessionDatesNotAtNoon) {
      note('session dates not at 12:00 UTC (moved to 12:00 of the same UTC day; legacy showed that day)', `${sessionDatesNotAtNoon} sessions`);
    }

    // -------------------------------------------------------------------------------------
    // Attendance: one date rule, and entries linked to tutors by _id

    const converted: AttendanceDocument[] = [];
    let attendanceDatesNotAtCst = 0;
    for (const legacy of legacyAttendance) {
      const id = legacy._id.toString();
      const stored = asDate(legacy.date);
      if (!stored) {
        note('attendance records without a valid date (skipped)', `attendance ${id}`);
        continue;
      }
      // Legacy stored each day at midnight Central Standard Time (fixed UTC-6).
      if (stored.getUTCHours() !== 6 || stored.getTime() % HOUR_MS !== 0) attendanceDatesNotAtCst++;
      const date = noonOfUtcDay(new Date(stored.getTime() - 6 * HOUR_MS));
      const lunchPeriod = Number(legacy.lunchPeriod);
      if (![4, 5, 6].includes(lunchPeriod)) {
        note('attendance records for a lunch period other than 4-6 (kept)', `attendance ${id}: "${legacy.lunchPeriod}"`);
      }

      const entries: AttendanceEntry[] = [];
      for (const entry of legacy.tutors ?? []) {
        const studentId = Number(entry.tutorId);
        const status = String(entry.status ?? '');
        const futureAbsence = asDate(entry.futureAbsenceDate);
        entries.push({
          _id: entry._id ?? new ObjectId(),
          tutorId: tutorIdByStudentId.get(studentId) ?? null,
          studentId,
          firstName: String(entry.tutorFirstName ?? '').trim(),
          lastName: String(entry.tutorLastName ?? '').trim(),
          email: normalizeEmail(entry.email),
          status: status as AttendanceStatus,
          futureMakeup: Boolean(entry.futureMakeup),
          futureAbsenceDate: futureAbsence ? noonOfUtcDay(futureAbsence) : null,
        });
      }
      const createdAt = asDate(legacy.createdAt) ?? legacy._id.getTimestamp();
      converted.push({
        _id: legacy._id,
        date,
        lunchPeriod: lunchPeriod as LunchPeriod,
        entries,
        createdAt,
        updatedAt: asDate(legacy.updatedAt) ?? createdAt,
      });
    }
    if (attendanceDatesNotAtCst) {
      note('attendance dates not at midnight Central Standard Time (06:00 UTC); read as that day in Central time', `${attendanceDatesNotAtCst} records`);
    }

    // Two records for the same day and lunch period: in legacy, saving a day again replaced
    // its record, so the most recently saved one is kept. (Early records were stored at odd
    // times, so a re-save, or the February 2026 import of the paper sheets, made another.)
    const byDay = new Map<string, AttendanceDocument[]>();
    for (const record of converted) {
      const key = `${ymd(record.date)} lunch ${record.lunchPeriod}`;
      byDay.set(key, [...(byDay.get(key) ?? []), record]);
    }
    const attendance: AttendanceDocument[] = [];
    let droppedEntries = 0;
    for (const [key, group] of byDay) {
      const newestFirst = [...group].sort(
        (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime() || b._id.toString().localeCompare(a._id.toString()),
      );
      attendance.push(newestFirst[0]);
      if (group.length > 1) {
        const dropped = newestFirst.slice(1);
        droppedEntries += dropped.reduce((sum, record) => sum + record.entries.length, 0);
        note('attendance records for the same day and lunch period (the most recently saved one is kept; the others are dropped)',
          `${key}: kept ${newestFirst[0]._id}, dropped ${dropped.map((r) => `${r._id} (${r.entries.length} entries)`).join(', ')}`);
      }
    }
    attendance.sort((a, b) => a.date.getTime() - b.date.getTime() || a.lunchPeriod - b.lunchPeriod);
    if (droppedEntries) note('attendance entries in the dropped duplicate records', `${droppedEntries} entries`);

    // Entries that match no tutor, and entries with an unknown status, in the records kept.
    const unmatchedDates: Date[] = [];
    for (const record of attendance) {
      for (const entry of record.entries) {
        if (!entry.tutorId) {
          unmatchedDates.push(record.date);
          note('attendance entries whose student ID matches no tutor (count toward no one, as in legacy)', `attendance ${record._id} entry ${entry._id}`);
        }
        if (!isAttendanceStatus(entry.status)) {
          note('attendance entries with an unknown status (count as 0)', `attendance ${record._id} entry ${entry._id}: "${entry.status}"`);
        }
      }
    }
    if (unmatchedDates.length) {
      const times = unmatchedDates.map((d) => d.getTime());
      const afterStart = unmatchedDates.filter((d) => d >= options.semesterStart).length;
      note('attendance entries whose student ID matches no tutor: when',
        `${unmatchedDates.length} entries dated ${ymd(new Date(Math.min(...times)))} to ${ymd(new Date(Math.max(...times)))}; ${afterStart} on or after the semester start`);
    }

    // Days missed from the migrated records, as the new app will count them.
    const computedDaysMissed = new Map<string, number>();
    for (const record of attendance) {
      if (record.date < options.semesterStart) continue;
      for (const entry of record.entries) {
        if (!entry.tutorId) continue;
        const key = entry.tutorId.toString();
        computedDaysMissed.set(key, (computedDaysMissed.get(key) ?? 0) + statusWeight(entry.status));
      }
    }
    const linkedSessions = new Map<string, number>();
    for (const session of sessions) {
      if (!session.tutorId) continue;
      const key = session.tutorId.toString();
      linkedSessions.set(key, (linkedSessions.get(key) ?? 0) + 1);
    }

    // -------------------------------------------------------------------------------------
    // Tutors

    const legacyTotals = new Map<string, { sessions: number; daysMissed: number }>();
    const tutors: TutorDocument[] = [];
    // Days missed come only from the attendance records in the new app (decided
    // 2026-12-23). Where the legacy counter disagrees with them, the number changes at
    // cutover; these are listed so the teacher can check them against their own sheet.
    const daysMissedChanges: string[] = [];
    for (const legacy of legacyTutors) {
      const id = legacy._id.toString();
      const where = `tutor ${label(legacy)}`;

      const grade = Number(legacy.grade);
      if (![9, 10, 11, 12].includes(grade)) note('tutor grades outside 9-12 (kept)', `${where}: "${legacy.grade}"`);
      const lunchPeriod = Number(legacy.lunchPeriod);
      if (![4, 5, 6].includes(lunchPeriod)) note('tutor lunch periods outside 4-6 (kept)', `${where}: "${legacy.lunchPeriod}"`);

      const daysAvailable: Weekday[] = [];
      for (const raw of legacy.daysAvailable ?? []) {
        const day = WEEKDAYS.find((d) => d.toLowerCase() === String(raw).trim().toLowerCase());
        if (day) {
          if (!daysAvailable.includes(day)) daysAvailable.push(day);
        } else note('days that aren\'t weekdays (dropped)', `${where}: "${raw}"`);
      }

      const legacySessionTotal = (legacy.sessionHistory?.length ?? 0) + (Number(legacy.pastSessionCount) || 0);
      let pastSessionCount = legacySessionTotal - (linkedSessions.get(id) ?? 0);
      if (pastSessionCount < 0) {
        note('tutors with more linked sessions than their legacy total (pastSessionCount set to 0; their total goes up)', `${where}: ${-pastSessionCount} more`);
        pastSessionCount = 0;
      }

      const legacyDaysMissed = Number(legacy.attendance);
      if (!Number.isFinite(legacyDaysMissed)) note('tutors whose days-missed counter isn\'t a number (taken as 0)', where);
      const legacyCounter = Number.isFinite(legacyDaysMissed) ? legacyDaysMissed : 0;
      const fromRecords = computedDaysMissed.get(id) ?? 0;
      if (Math.abs(fromRecords - legacyCounter) > 1e-9) {
        daysMissedChanges.push(`${where}: ${legacyCounter} → ${fromRecords}`);
      }

      legacyTotals.set(id, { sessions: legacySessionTotal, daysMissed: legacyCounter });
      tutors.push({
        _id: legacy._id,
        email: normalizeEmail(legacy.email),
        studentId: Number(legacy.tutorID),
        firstName: String(legacy.tutorFirstName ?? '').trim(),
        lastName: String(legacy.tutorLastName ?? '').trim(),
        grade: grade as Grade,
        returning: Boolean(legacy.returning),
        lunchPeriod: lunchPeriod as LunchPeriod,
        daysAvailable,
        classes: convertClasses(legacy.classes, where),
        isActive: legacy.isActive !== false,
        pastSessionCount,
        createdAt: legacy._id.getTimestamp(),
        updatedAt: now,
      });
    }

    // Which semester start changes the fewest tutors' days missed? Legacy reset the counters
    // to 0 with purge-attendance.js (or recomputed them from a date with
    // backfill-attendance.js --since), so at the date of the last reset, records and
    // counters agree for almost everyone.
    const candidates: { day: string; tutors: number }[] = [];
    {
      const tally = new Map<string, number>();
      const countDifferences = () =>
        legacyTutors.filter((tutor) => {
          const id = tutor._id.toString();
          return Math.abs((tally.get(id) ?? 0) - legacyTotals.get(id)!.daysMissed) > 1e-9;
        }).length;
      const newestFirst = [...attendance].sort((a, b) => b.date.getTime() - a.date.getTime());
      for (let i = 0; i < newestFirst.length; i++) {
        const record = newestFirst[i];
        for (const entry of record.entries) {
          if (!entry.tutorId) continue;
          const id = entry.tutorId.toString();
          tally.set(id, (tally.get(id) ?? 0) + statusWeight(entry.status));
        }
        const next = newestFirst[i + 1];
        if (!next || next.date.getTime() !== record.date.getTime()) {
          candidates.push({ day: ymd(record.date), tutors: countDifferences() });
        }
      }
    }
    const bestStarts = [...candidates].sort((a, b) => a.tutors - b.tutors || b.day.localeCompare(a.day)).slice(0, 5);

    // -------------------------------------------------------------------------------------
    // Tutoring requests

    const requests: TutoringRequestDocument[] = [];
    let directRequests = 0;
    for (const legacy of legacyRequests) {
      const id = legacy._id.toString();
      const where = `request ${id}`;
      if (legacy.requestType === 'direct') directRequests++;
      const preferred = asDate(legacy.preferredDate);
      if (!preferred) {
        note('requests without a valid preferred date (skipped)', where);
        continue;
      }
      let preferredPeriod = Number(String(legacy.preferredPeriod ?? '').trim());
      if (![4, 5, 6].includes(preferredPeriod)) {
        note('requests whose lunch period isn\'t 4-6 (a number is kept; anything else is stored as 0)', `${where}: "${legacy.preferredPeriod}"`);
        if (!Number.isFinite(preferredPeriod)) preferredPeriod = 0;
      }
      let status = (legacy.status ?? 'pending') as RequestStatus;
      if (!REQUEST_STATUSES.includes(status)) {
        note('requests with an unknown status (made pending)', `${where}: "${legacy.status}"`);
        status = 'pending';
      }
      if (legacy.tutorId && !legacyTutorsById.has(legacy.tutorId.toString())) {
        note('requests whose tutor no longer exists (kept)', where);
      }
      const createdAt = asDate(legacy.createdAt) ?? legacy._id.getTimestamp();
      requests.push({
        _id: legacy._id,
        studentEmail: normalizeEmail(legacy.studentEmail),
        studentFirstName: String(legacy.studentFirstName ?? 'Student').trim(),
        studentLastName: String(legacy.studentLastName ?? '').trim(),
        studentNumber: String(legacy.studentID ?? '').trim(),
        studentGrade: String(legacy.studentGrade ?? '').trim(),
        subject: String(legacy.subject ?? '').trim(),
        className: convertClassName(legacy.class, where),
        topic: String(legacy.topic ?? '').trim(),
        preferredDate: noonOfUtcDay(preferred),
        preferredPeriod: preferredPeriod as LunchPeriod,
        notes: String(legacy.additionalNotes ?? '').trim(),
        status,
        tutorId: legacy.tutorId ?? null,
        tutorName: legacy.tutorName ? String(legacy.tutorName).trim() : null,
        tutorEmail: legacy.tutorEmail ? normalizeEmail(legacy.tutorEmail) : null,
        responseMessage: String(legacy.responseMessage ?? '').trim(),
        respondedAt: asDate(legacy.respondedAt),
        createdAt,
        updatedAt: asDate(legacy.updatedAt) ?? createdAt,
      });
    }
    if (directRequests) note('direct requests (the new app has none; they keep their status)', `${directRequests} requests`);

    // -------------------------------------------------------------------------------------
    // Users: every role, mirroring legacy resolveUser(). The first matching rule wins.

    const people = new Map<string, { name: string; role: Role; rule: string }>();
    const tutorByEmail = new Map(legacyTutors.map((t) => [normalizeEmail(t.email), t]));
    const teacherByEmail = new Map<string, LegacyTeacher>();
    for (const teacher of legacyTeachers) {
      const email = normalizeEmail(teacher.email);
      if (!email) note('teacher records without an email (skipped)', `teacher ${teacher._id}`);
      else if (teacherByEmail.has(email)) note('teacher records for the same email (the first wins)', `teacher ${teacher._id}`);
      else teacherByEmail.set(email, teacher);
    }
    const nameFor = (email: string) => {
      const tutor = tutorByEmail.get(email);
      if (tutor) return `${String(tutor.tutorFirstName ?? '').trim()} ${String(tutor.tutorLastName ?? '').trim()}`.trim();
      const teacher = teacherByEmail.get(email);
      if (teacher) return `${String(teacher.teacherFirstName ?? '').trim()} ${String(teacher.teacherLastName ?? '').trim()}`.trim();
      return email.split('@')[0];
    };
    const addPerson = (email: string, role: Role, rule: string) => {
      if (email && !people.has(email)) people.set(email, { name: nameFor(email), role, rule });
    };

    for (const email of options.developers) addPerson(email, 'developer', '--developer');
    for (const tutor of legacyTutors) {
      if (tutor.isActive === false) continue;
      let role: Role = 'tutor';
      if (tutor.role && isRole(tutor.role)) role = tutor.role;
      else if (tutor.role) note('tutors with an unknown role (made tutor)', `tutor ${label(tutor)}: "${tutor.role}"`);
      addPerson(normalizeEmail(tutor.email), role, 'active tutor');
    }
    for (const [email, teacher] of teacherByEmail) {
      const role: Role = teacher.admin ? 'admin' : 'teacher';
      const existing = people.get(email);
      if (existing?.rule === 'active tutor' && existing.role !== role) {
        note('people with a teacher record and an active tutor record that disagree (the tutor record wins, as in legacy)',
          `teacher ${teacher._id} (${role}) and tutor ${tutorByEmail.get(email)?._id} (${existing.role})${v ? `: ${email}` : ''}`);
      }
      addPerson(email, role, 'teacher record');
    }
    for (const tutor of legacyTutors) {
      const email = normalizeEmail(tutor.email);
      if (tutor.isActive === false) addPerson(email, defaultRoleForEmail(email), 'inactive tutor');
    }

    const users: UserDocument[] = [...people].map(([email, person]) => ({
      _id: new ObjectId(),
      email,
      name: person.name,
      role: person.role,
      googleId: null,
      createdAt: now,
      lastSignInAt: null,
    }));

    const settings: SettingsDocument = { _id: 'attendance', semesterStart: options.semesterStart };

    // -------------------------------------------------------------------------------------
    // The report

    console.log('\nLegacy collections not migrated:');
    printList(notMigrated.length ? notMigrated : ['none'], true, '  ');

    console.log('\nNotes (each handled by the rule in its heading):');
    if (notes.size === 0) console.log('  none');
    for (const [kind, details] of notes) {
      console.log(`  ${kind}: ${details.length}`);
      printList(details, v);
    }

    console.log(`\nDays missed that change at cutover (legacy counter → the records since ${ymd(options.semesterStart)}): ${daysMissedChanges.length} tutors`);
    console.log('  The new app counts only the records. Check these against the teacher\'s sheet, and fix');
    console.log('  any day that is wrong on the Admin Attendance page after cutover.');
    // Always the whole list: the teacher reconciles every one of these at cutover.
    printList(daysMissedChanges, true, '  ');
    if (bestStarts.length) {
      console.log('  The semester starts that change the fewest tutors (school days with attendance):');
      for (const { day, tutors: count } of bestStarts) console.log(`    ${day}: ${count} tutors`);
    }

    console.log('\nUsers by role:');
    for (const role of ROLES) {
      console.log(`  ${role.padEnd(10)} ${users.filter((u) => u.role === role).length}`);
    }
    if (!users.some((u) => u.role === 'developer')) {
      console.log('  WARNING: no one has the developer role. Pass --developer <your email>, or only an Atlas edit can grant it.');
    }

    console.log('\nCounts (legacy → new):');
    const counts: [string, number, number][] = [
      ['tutors → tutors', legacyTutors.length, tutors.length],
      ['teachers + tutors → users', legacyTeachers.length + legacyTutors.length, users.length],
      ['sessions → tutoringSessions', legacySessions.length, sessions.length],
      ['tutoringrequests → tutoringRequests', legacyRequests.length, requests.length],
      ['attendances → attendance', legacyAttendance.length, attendance.length],
    ];
    for (const [name, before, after] of counts) console.log(`  ${name.padEnd(38)} ${String(before).padStart(6)} → ${after}`);

    if (blocking.length) {
      console.log(`\nBLOCKING PROBLEMS: ${blocking.length}. Fix these in the legacy data first. Nothing was written.`);
      printList(blocking, true, '  ');
      process.exitCode = 1;
      return;
    }

    if (options.dryRun) {
      // In memory, the totals match by construction unless a pastSessionCount was clamped.
      const mismatches = tutors.filter((tutor) => {
        const legacy = legacyTotals.get(tutor._id.toString())!;
        return legacy.sessions !== (linkedSessions.get(tutor._id.toString()) ?? 0) + tutor.pastSessionCount;
      });
      console.log(`\nVerification (in memory): ${mismatches.length} total-session mismatches. The real check runs after writing.`);
      console.log('\nDry run: nothing was written.');
      return;
    }

    // -------------------------------------------------------------------------------------
    // Write

    await guardTarget(target, options);
    await ensureIndexes(target);
    if (users.length) await target.collection<UserDocument>('users').insertMany(users);
    if (tutors.length) await target.collection<TutorDocument>('tutors').insertMany(tutors);
    if (sessions.length) await target.collection<TutoringSessionDocument>('tutoringSessions').insertMany(sessions);
    if (requests.length) await target.collection<TutoringRequestDocument>('tutoringRequests').insertMany(requests);
    if (attendance.length) await target.collection<AttendanceDocument>('attendance').insertMany(attendance);
    await target.collection<SettingsDocument>('settings').insertOne(settings);

    console.log(`\nWrote to "${options.to}":`);
    for (const name of NEW_COLLECTIONS) {
      console.log(`  ${name.padEnd(18)} ${await target.collection(name).countDocuments()}`);
    }

    // -------------------------------------------------------------------------------------
    // Verify: the new app's own counting code, run on the written database, must give every
    // tutor the same total sessions as legacy, and the days missed the records give (the
    // changes from legacy's counters are listed in the report above).

    const [sessionTotals, daysMissed] = await Promise.all([
      countSessionsByTutor(target),
      countDaysMissedByTutor(target),
    ]);
    const mismatches: string[] = [];
    for (const tutor of legacyTutors) {
      const id = tutor._id.toString();
      const legacy = legacyTotals.get(id)!;
      if (sessionTotals[id] !== legacy.sessions) {
        mismatches.push(`tutor ${label(tutor)}: total sessions ${sessionTotals[id]}, legacy ${legacy.sessions}`);
      }
      const fromRecords = computedDaysMissed.get(id) ?? 0;
      if (Math.abs((daysMissed[id] ?? 0) - fromRecords) > 1e-9) {
        mismatches.push(`tutor ${label(tutor)}: days missed ${daysMissed[id]}, records ${fromRecords}`);
      }
    }
    console.log(`\nVerification (the app's counting code on "${options.to}"): ${mismatches.length} mismatches`);
    printList(mismatches, true, '  ');
    if (mismatches.length) process.exitCode = 1;
  } finally {
    await targetClient.close();
    if (sourceClient !== targetClient) await sourceClient.close();
  }
}

// Refuse to write into a database that already has the new collections, unless --force,
// which empties them first.
async function guardTarget(target: Db, options: Options) {
  const existing = (await target.listCollections({}, { nameOnly: true }).toArray())
    .map((c) => c.name)
    .filter((name) => NEW_COLLECTIONS.includes(name));
  let documents = 0;
  for (const name of existing) documents += await target.collection(name).countDocuments();
  if (documents === 0) return;
  if (!options.force) {
    fail(`\n"${options.to}" already has ${documents} documents in the new collections. Nothing was written. Use --force to replace them.`);
  }
  console.log(`\n--force: emptying the new collections in "${options.to}" (${documents} documents) before writing.`);
  for (const name of existing) await target.collection(name).drop();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
