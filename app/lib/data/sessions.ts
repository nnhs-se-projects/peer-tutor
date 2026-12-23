// Reads for tutoring sessions.
import { Db, Document } from 'mongodb';
import { getDb } from '@/app/lib/db';
import { CountsByTutor } from '@/app/lib/definitions';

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
