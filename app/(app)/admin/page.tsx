import { Metadata } from 'next';
import { requireRole } from '@/app/lib/session';
import { fetchRecentSessions } from '@/app/lib/data/sessions';
import { formatDateOnly } from '@/app/lib/dates';
import { cardClass } from '@/app/ui/form-styles';

export const metadata: Metadata = {
  title: 'Admin Resources',
};

// The admin home: the 10 most recent sessions.
export default async function Page() {
  await requireRole('admin');
  const sessions = await fetchRecentSessions(10);
  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-center text-4xl font-bold text-white">Admin Resources</h1>
      <section className={cardClass}>
        <h2 className="mb-4 text-2xl font-bold text-gray-800">Recent Sessions</h2>
        {sessions.length === 0 ? (
          <p className="text-center text-gray-500">No sessions have been logged yet.</p>
        ) : (
          <ul className="space-y-4">
            {sessions.map((session) => (
              <li key={session._id} className="rounded-lg border border-gray-200 p-4 transition-shadow hover:shadow-md">
                <div className="font-bold">
                  {session.department} - {session.className}
                </div>
                <div className="text-sm text-gray-600">Date: {formatDateOnly(session.date)}</div>
                <div className="text-sm text-gray-600">Tutor: {session.tutorName}</div>
                <div className="text-sm text-gray-600">Tutee: {session.tuteeName}</div>
                <div className="text-sm text-gray-600">Focus: {session.focus}</div>
                <div className="text-sm text-gray-600">Work Accomplished: {session.workAccomplished}</div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
