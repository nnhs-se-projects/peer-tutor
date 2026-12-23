// Reads for tutoring sessions.
import { Db, Document } from 'mongodb';
import { getDb, getTutoringSessionsCollection, toObjectId } from '@/app/lib/db';
import { CountsByTutor, SessionRow, Tutor, TutoringSession } from '@/app/lib/definitions';
import { TutoringSessionDocument } from '@/app/lib/db';
import { focusLabel } from '@/app/lib/courses';
import { toDateOnlyString } from '@/app/lib/dates';

// Aggregation stages, run on `tutors`, that add `totalSessions`: the sessions logged on
// the site (tutoringSessions with this tutor's _id) plus pastSessionCount, the sessions
// from before the site. Shared with the leaderboard.
export const TOTAL_SESSIONS_STAGES: Document[] = [
  {
    $lookup: {
      from: 'tutoringSessions',
      localField: '_id',
      foreignField: 'tutorId',
      pipeline: [{ $count: 'n' }],
      as: 'logged',
    },
  },
  {
    $addFields: {
      totalSessions: {
        $add: [{ $ifNull: [{ $first: '$logged.n' }, 0] }, { $ifNull: ['$pastSessionCount', 0] }],
      },
    },
  },
];

// Every tutor's total sessions in `db`, keyed by the tutor's _id. The migration script
// calls this directly to check its work; the app calls fetchSessionCounts().
export async function countSessionsByTutor(db: Db): Promise<CountsByTutor> {
  const rows = await db
    .collection('tutors')
    .aggregate<{ _id: unknown; totalSessions: number }>([
      ...TOTAL_SESSIONS_STAGES,
      { $project: { totalSessions: 1 } },
    ])
    .toArray();
  return Object.fromEntries(rows.map((row) => [String(row._id), row.totalSessions]));
}

// Every tutor's total sessions, keyed by the tutor's _id.
export async function fetchSessionCounts(): Promise<CountsByTutor> {
  try {
    return await countSessionsByTutor(await getDb());
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the session counts.');
  }
}

// One tutor's total sessions: the sessions logged on the site plus pastSessionCount.
export async function fetchTotalSessionsForTutor(tutor: Tutor): Promise<number> {
  try {
    const collection = await getTutoringSessionsCollection();
    const logged = await collection.countDocuments({ tutorId: toObjectId(tutor._id) });
    return logged + tutor.pastSessionCount;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error("Failed to count the tutor's sessions.");
  }
}

// A tutor's sessions on the site, oldest first, as the legacy attendance page listed them.
export async function fetchSessionsForTutor(tutorId: string): Promise<TutoringSession[]> {
  try {
    const id = toObjectId(tutorId);
    if (!id) return [];
    const collection = await getTutoringSessionsCollection();
    const docs = await collection.find({ tutorId: id }).sort({ date: 1, createdAt: 1 }).toArray();
    return docs.map((doc) => ({
      _id: doc._id.toString(),
      date: toDateOnlyString(doc.date),
      department: doc.department,
      className: doc.className,
      tuteeName: doc.tuteeName,
      period: doc.period,
    }));
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error("Failed to fetch the tutor's sessions.");
  }
}

function toSessionRow(doc: TutoringSessionDocument): SessionRow {
  return {
    _id: doc._id.toString(),
    date: toDateOnlyString(doc.date),
    tuteeName: doc.tuteeName,
    tutorName: doc.tutorName,
    period: doc.period,
    teacher: doc.teacher || 'Not Specified',
    department: doc.department,
    className: doc.className,
    focus: focusLabel(doc.focus),
    workAccomplished: doc.workAccomplished,
    isMakeup: doc.isMakeup,
  };
}

// Every session, newest first: the session table.
export async function fetchSessions(): Promise<SessionRow[]> {
  try {
    const collection = await getTutoringSessionsCollection();
    const docs = await collection.find({}).sort({ date: -1, createdAt: -1 }).toArray();
    return docs.map(toSessionRow);
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the sessions.');
  }
}

// The most recent sessions, for the admin home.
export async function fetchRecentSessions(limit = 10): Promise<SessionRow[]> {
  try {
    const collection = await getTutoringSessionsCollection();
    const docs = await collection.find({}).sort({ date: -1, createdAt: -1 }).limit(limit).toArray();
    return docs.map(toSessionRow);
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the recent sessions.');
  }
}
