// Reads for the leaderboard.
import { getTutorsCollection } from '@/app/lib/db';
import { LeaderboardEntry } from '@/app/lib/definitions';
import { TOTAL_SESSIONS_STAGES } from '@/app/lib/data/sessions';

// The tutors with the most sessions, active or not, as the legacy home page ranked them.
// Ties keep the order the tutors were added in.
export async function fetchLeaderboard(limit = 15): Promise<LeaderboardEntry[]> {
  try {
    const collection = await getTutorsCollection();
    const rows = await collection
      .aggregate<{ _id: unknown; firstName: string; lastName: string; totalSessions: number }>([
        ...TOTAL_SESSIONS_STAGES,
        { $sort: { totalSessions: -1, _id: 1 } },
        { $limit: limit },
        { $project: { firstName: 1, lastName: 1, totalSessions: 1 } },
      ])
      .toArray();
    return rows.map((row) => ({
      tutorId: String(row._id),
      firstName: row.firstName,
      lastName: row.lastName,
      totalSessions: row.totalSessions,
    }));
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the leaderboard.');
  }
}
