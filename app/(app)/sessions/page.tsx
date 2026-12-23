import { Metadata } from 'next';
import { requireRole } from '@/app/lib/session';
import { fetchSessions } from '@/app/lib/data/sessions';
import { formatDateOnly } from '@/app/lib/dates';
import DataTable, { Column, DataRow } from '@/app/ui/data-table/data-table';
import { cardClass } from '@/app/ui/form-styles';

export const metadata: Metadata = {
  title: 'Session Table',
};

const COLUMNS: Column[] = [
  { key: 'date', header: 'Timestamp', sortable: true, searchable: true },
  { key: 'tuteeName', header: 'Tutee Name', sortable: true, searchable: true },
  { key: 'tutorName', header: 'Tutor Name', sortable: true, searchable: true },
  { key: 'period', header: 'Session Period', sortable: true, searchable: true },
  { key: 'teacher', header: 'Specific Teacher', sortable: true, searchable: true },
  { key: 'department', header: 'Department', sortable: true, searchable: true },
  { key: 'className', header: 'Specific Class', sortable: true, searchable: true },
  { key: 'focus', header: 'Focus of Session', sortable: true, searchable: true },
  { key: 'workAccomplished', header: 'Assignment', sortable: true, searchable: true },
  { key: 'makeup', header: 'Makeup', sortable: true, searchable: true },
];

// Every session, newest first.
export default async function Page() {
  await requireRole('teacher');
  const sessions = await fetchSessions();
  const rows: DataRow[] = sessions.map((session) => ({
    id: session._id,
    values: {
      date: formatDateOnly(session.date),
      tuteeName: session.tuteeName,
      tutorName: session.tutorName,
      period: session.period,
      teacher: session.teacher,
      department: session.department,
      className: session.className,
      focus: session.focus,
      workAccomplished: session.workAccomplished,
      makeup: session.isMakeup ? 'Yes' : 'No',
    },
    sortValues: { date: session.date },
  }));

  return (
    <main className="mx-auto w-full max-w-[1600px] px-4 py-8">
      <h1 className="mb-8 text-center text-4xl font-bold text-white">Session Database</h1>
      <div className={cardClass}>
        <DataTable columns={COLUMNS} rows={rows} exportName="sessions-export" sheetName="Sessions" emptyMessage="No sessions have been logged yet." />
      </div>
    </main>
  );
}
