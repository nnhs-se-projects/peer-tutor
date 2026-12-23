import { Tutor, TutoringSession } from '@/app/lib/definitions';
import { formatDateOnly } from '@/app/lib/dates';

// A tutor's name, days missed, total sessions and session history.
export default function AttendanceSummary({
  tutor,
  daysMissed,
  totalSessions,
  sessions,
}: {
  tutor: Tutor;
  daysMissed: number;
  totalSessions: number;
  sessions: TutoringSession[];
}) {
  const stats = [
    { label: 'Tutor Name', value: `${tutor.firstName} ${tutor.lastName}` },
    { label: 'Days Missed', value: daysMissed },
    { label: 'Number of Sessions', value: totalSessions },
  ];
  return (
    <div>
      <h3 className="mb-4 text-xl font-bold text-gray-800">Tutor Information</h3>
      <dl className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-lg bg-blue-50 p-4">
            <dt className="text-sm text-gray-600">{stat.label}</dt>
            <dd className="text-2xl font-bold text-tutor-blue">{stat.value}</dd>
          </div>
        ))}
      </dl>
      <h3 className="mb-4 text-xl font-bold text-gray-800">Session History</h3>
      {sessions.length === 0 ? (
        <p className="text-gray-500">No sessions logged on the site yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-tutor-sky text-white">
              <tr>
                <th className="px-4 py-2">Date</th>
                <th className="px-4 py-2">Department</th>
                <th className="px-4 py-2">Student</th>
                <th className="px-4 py-2">Period</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => (
                <tr key={session._id} className="odd:bg-white even:bg-gray-50">
                  <td className="px-4 py-2">{formatDateOnly(session.date)}</td>
                  <td className="px-4 py-2">{session.department}</td>
                  <td className="px-4 py-2">{session.tuteeName}</td>
                  <td className="px-4 py-2">{session.period}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
