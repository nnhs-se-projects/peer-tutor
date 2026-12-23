import Form from 'next/form';
import { Metadata } from 'next';
import { requireRole } from '@/app/lib/session';
import { hasRole } from '@/app/lib/roles';
import { fetchTutorByEmail, fetchTutorByStudentId } from '@/app/lib/data/tutors';
import { fetchDaysMissed } from '@/app/lib/data/attendance';
import { fetchSessionsForTutor, fetchTotalSessionsForTutor } from '@/app/lib/data/sessions';
import AttendanceSummary from '@/app/ui/tutor/attendance-summary';
import { cardClass, inputClass, labelClass } from '@/app/ui/form-styles';

export const metadata: Metadata = {
  title: 'Tutor Attendance',
};

// A tutor's own days missed and sessions. Leads and up can look anyone up by student ID
// (?studentId=); a tutor asking for someone else is told they can only see their own.
export default async function Page(props: { searchParams: Promise<{ studentId?: string }> }) {
  const user = await requireRole('tutor');
  const { studentId } = await props.searchParams;
  const canLookUp = hasRole(user.role, 'lead');
  const ownTutor = await fetchTutorByEmail(user.email);

  const askedFor = studentId ? Number(studentId) : null;
  const askingForSomeoneElse = askedFor !== null && askedFor !== ownTutor?.studentId;
  let message: string | null = null;
  let tutor = ownTutor;
  if (askingForSomeoneElse) {
    if (!canLookUp) {
      message = 'You can only view your own attendance.';
      tutor = null;
    } else {
      tutor = await fetchTutorByStudentId(askedFor);
      if (!tutor) message = 'No tutor has that ID number.';
    }
  } else if (!ownTutor) {
    message = canLookUp
      ? 'Enter a tutor ID number to look them up.'
      : 'There is no tutor record for the account you signed in with. Fill out the expertise form first.';
  }

  const [daysMissed, totalSessions, sessions] = tutor
    ? await Promise.all([
        fetchDaysMissed([tutor._id]).then((counts) => counts[tutor._id] ?? 0),
        fetchTotalSessionsForTutor(tutor),
        fetchSessionsForTutor(tutor._id),
      ])
    : [0, 0, []];

  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-center text-4xl font-bold text-white">Tutor Attendance</h1>
      <div className={`${cardClass} mx-auto max-w-4xl`}>
        {canLookUp && (
          <Form action="/tutor/attendance" className="flex flex-col gap-3 md:flex-row md:items-end">
            <div className="grow">
              <label htmlFor="studentId" className={labelClass}>
                ID Number
              </label>
              <input
                id="studentId"
                name="studentId"
                inputMode="numeric"
                defaultValue={studentId ?? ownTutor?.studentId ?? ''}
                placeholder="Enter a tutor ID"
                className={inputClass}
              />
            </div>
            <button className="rounded-lg bg-tutor-sky px-6 py-2 font-medium text-white hover:bg-blue-800">Look up</button>
          </Form>
        )}
        {message && <p className="mt-4 text-gray-700">{message}</p>}
        {tutor && (
          <div className={canLookUp ? 'mt-6' : ''}>
            <AttendanceSummary tutor={tutor} daysMissed={daysMissed} totalSessions={totalSessions} sessions={sessions} />
          </div>
        )}
      </div>
    </main>
  );
}
