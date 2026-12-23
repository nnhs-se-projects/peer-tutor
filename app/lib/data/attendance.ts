// Reads for attendance.
import { Db, ObjectId } from 'mongodb';
import { AttendanceDocument, getAttendanceCollection, getDb, getTutorsCollection, SettingsDocument, toObjectId, TutorDocument } from '@/app/lib/db';
import { AttendanceRecord, CountsByTutor, TutorAbsence } from '@/app/lib/definitions';
import { LunchPeriod } from '@/app/lib/courses';
import { parseDateOnly, toDateOnlyString } from '@/app/lib/dates';
import { STATUS_WEIGHTS } from '@/app/lib/attendance';

// Each tutor's days missed in `db`, keyed by the tutor's _id: the status weights (absent 1,
// tardy 0.5, makeup -1) of their attendance entries since the semester start. The records
// are the only source: to change someone's days missed, fix the day's record. Pass ids to
// count only those tutors; otherwise every tutor is included, with 0 for anyone who has no
// entries. The number can go below 0. The migration script calls this directly to check
// its work; the app calls fetchDaysMissed().
export async function countDaysMissedByTutor(db: Db, tutorIds?: ObjectId[]): Promise<CountsByTutor> {
  const settings = await db
    .collection<SettingsDocument>('settings')
    .findOne({ _id: 'attendance' });
  const semesterStart = settings?.semesterStart ?? null;

  const tutors = await db
    .collection<TutorDocument>('tutors')
    .find(tutorIds ? { _id: { $in: tutorIds } } : {}, { projection: { _id: 1 } })
    .toArray();
  const daysMissed: CountsByTutor = Object.fromEntries(tutors.map((tutor) => [tutor._id.toString(), 0]));

  // Before $unwind, a filter on 'entries.tutorId' matches whole records; after it, single
  // entries. ($ne: null on the whole record would drop a day if any one entry had no tutor.)
  const forTutors = tutorIds ? { 'entries.tutorId': { $in: tutorIds } } : {};
  const rows = await db
    .collection<AttendanceDocument>('attendance')
    .aggregate<{ _id: ObjectId; weight: number }>([
      { $match: { ...(semesterStart ? { date: { $gte: semesterStart } } : {}), ...forTutors } },
      { $unwind: '$entries' },
      { $match: tutorIds ? forTutors : { 'entries.tutorId': { $ne: null } } },
      {
        $group: {
          _id: '$entries.tutorId',
          weight: {
            $sum: {
              $switch: {
                branches: Object.entries(STATUS_WEIGHTS).map(([status, weight]) => ({
                  case: { $eq: ['$entries.status', status] },
                  then: weight,
                })),
                default: 0,
              },
            },
          },
        },
      },
    ])
    .toArray();

  for (const row of rows) {
    const id = row._id.toString();
    // Entries of a deleted tutor have no tutor record to report against.
    if (id in daysMissed) daysMissed[id] += row.weight;
  }
  return daysMissed;
}

// Each tutor's days missed, keyed by the tutor's _id (see countDaysMissedByTutor). Pass
// ids to count only those tutors.
export async function fetchDaysMissed(tutorIds?: string[]): Promise<CountsByTutor> {
  try {
    const ids = tutorIds?.map(toObjectId).filter((id): id is ObjectId => id !== null);
    return await countDaysMissedByTutor(await getDb(), ids);
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch days missed.');
  }
}

function toAttendanceRecord(doc: AttendanceDocument): AttendanceRecord {
  return {
    _id: doc._id.toString(),
    date: toDateOnlyString(doc.date),
    lunchPeriod: doc.lunchPeriod,
    entries: doc.entries.map((entry) => ({
      _id: entry._id.toString(),
      tutorId: entry.tutorId?.toString() ?? null,
      studentId: entry.studentId,
      firstName: entry.firstName,
      lastName: entry.lastName,
      email: entry.email,
      status: entry.status,
      futureMakeup: entry.futureMakeup,
      futureAbsenceDate: entry.futureAbsenceDate ? toDateOnlyString(entry.futureAbsenceDate) : null,
    })),
  };
}

// The saved attendance for a day ("YYYY-MM-DD") and lunch period, or null.
export async function fetchAttendanceRecord(date: string, lunchPeriod: LunchPeriod): Promise<AttendanceRecord | null> {
  try {
    const day = parseDateOnly(date);
    if (!day) return null;
    const collection = await getAttendanceCollection();
    const doc = await collection.findOne({ date: day, lunchPeriod });
    return doc ? toAttendanceRecord(doc) : null;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the attendance record.');
  }
}

// Active tutors whose days missed are at least `min`, most first.
export async function fetchTutorsWithDaysMissed(min: number): Promise<TutorAbsence[]> {
  try {
    const [daysMissed, tutors] = await Promise.all([
      fetchDaysMissed(),
      (await getTutorsCollection()).find({ isActive: true }).toArray(),
    ]);
    return tutors
      .map((tutor) => ({
        _id: tutor._id.toString(),
        name: `${tutor.firstName} ${tutor.lastName}`,
        email: tutor.email,
        daysMissed: daysMissed[tutor._id.toString()] ?? 0,
      }))
      .filter((tutor) => tutor.daysMissed >= min)
      .sort((a, b) => b.daysMissed - a.daysMissed || a.name.localeCompare(b.name));
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the tutors with absences.');
  }
}
