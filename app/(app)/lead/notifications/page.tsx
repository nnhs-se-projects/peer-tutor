import Form from 'next/form';
import { Metadata } from 'next';
import { requireRole } from '@/app/lib/session';
import { fetchTutorsWithDaysMissed } from '@/app/lib/data/attendance';
import { fetchTutorDirectory } from '@/app/lib/data/tutors';
import AbsenceTable from '@/app/ui/notifications/absence-table';
import MessageForm from '@/app/ui/notifications/message-form';
import { cardClass } from '@/app/ui/form-styles';

export const metadata: Metadata = {
  title: 'Absence Notifications',
};

const THRESHOLDS = [1, 2, 3];

// Absence notices (?min=, the legacy default 2+) and a message to chosen tutors.
export default async function Page(props: { searchParams: Promise<{ min?: string }> }) {
  await requireRole('lead');
  const { min: minParam } = await props.searchParams;
  const min = THRESHOLDS.includes(Number(minParam)) ? Number(minParam) : 2;
  const [absentTutors, directory] = await Promise.all([fetchTutorsWithDaysMissed(min), fetchTutorDirectory()]);

  return (
    <main className="container mx-auto space-y-8 px-4 py-8">
      <section className={cardClass}>
        <h1 className="mb-2 text-3xl font-bold text-gray-800">Absence Notifications</h1>
        <p className="mb-4 text-gray-600">
          Send automated notifications to tutors with outstanding absences. Use the controls below to notify tutors who
          have missed sessions.
        </p>
        <Form action="/lead/notifications" className="mb-4 flex items-center gap-3">
          <label htmlFor="min" className="font-medium text-gray-700">
            Minimum absences:
          </label>
          <select id="min" name="min" defaultValue={min} className="rounded-lg border border-gray-300 bg-white px-3 py-2">
            {THRESHOLDS.map((value) => (
              <option key={value} value={value}>
                {value}+
              </option>
            ))}
          </select>
          <button className="rounded-lg bg-tutor-sky px-4 py-2 font-medium text-white hover:bg-blue-800">Load Tutors</button>
        </Form>
        <AbsenceTable key={min} tutors={absentTutors} min={min} />
      </section>
      <section className={cardClass}>
        <h2 className="mb-2 text-3xl font-bold text-gray-800">Send a Custom Notification Email</h2>
        <p className="mb-4 text-gray-600">Send a message to the tutors you choose. Use the filters to find specific tutors.</p>
        <MessageForm tutors={directory} />
      </section>
    </main>
  );
}
