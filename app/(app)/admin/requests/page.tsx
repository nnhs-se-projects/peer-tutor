import { Metadata } from 'next';
import { requireRole } from '@/app/lib/session';
import { fetchAllRequests } from '@/app/lib/data/requests';
import { REQUEST_STATUSES, RequestStatus } from '@/app/lib/definitions';
import { formatDateOnly } from '@/app/lib/dates';
import DataTable, { Column, DataRow } from '@/app/ui/data-table/data-table';
import StatusTabs from '@/app/ui/requests/status-tabs';
import { cardClass } from '@/app/ui/form-styles';

export const metadata: Metadata = {
  title: 'Tutor Requests',
};

const COLUMNS: Column[] = [
  { key: 'tutorName', header: 'Tutor Name', sortable: true, searchable: true },
  { key: 'tuteeName', header: 'Tutee Name', sortable: true, searchable: true },
  { key: 'subject', header: 'Subject', sortable: true, searchable: true },
  { key: 'className', header: 'Class', sortable: true, searchable: true },
  { key: 'day', header: 'Day (Preferred Date)', sortable: true, searchable: true },
  { key: 'status', header: 'Status', sortable: true, searchable: true },
  { key: 'notes', header: 'Notes', searchable: true },
];

const BADGES: Record<RequestStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  accepted: 'bg-green-100 text-green-800',
  completed: 'bg-blue-100 text-blue-800',
  declined: 'bg-red-100 text-red-800',
};

// Every tutoring request, newest first, with status tabs (?status=).
export default async function Page(props: { searchParams: Promise<{ status?: string }> }) {
  await requireRole('admin');
  const { status: statusParam } = await props.searchParams;
  const status = REQUEST_STATUSES.find((s) => s === statusParam);
  const requests = await fetchAllRequests(status);

  const rows: DataRow[] = requests.map((request) => ({
    id: request._id,
    values: {
      tutorName: request.tutorName || 'Unassigned',
      tuteeName: `${request.studentFirstName} ${request.studentLastName}`.trim(),
      subject: request.subject,
      className: request.className,
      day: formatDateOnly(request.preferredDate, { weekday: 'long', month: 'numeric', day: 'numeric', year: 'numeric' }),
      status: request.status,
      notes: request.notes || '—',
    },
    sortValues: { day: request.preferredDate },
    display: {
      status: <span className={`rounded px-2 py-1 text-xs font-medium capitalize ${BADGES[request.status]}`}>{request.status}</span>,
    },
  }));

  return (
    <main className="mx-auto w-full max-w-[1600px] px-4 py-8">
      <h1 className="mb-8 text-center text-4xl font-bold text-white">📩 Tutor Requests</h1>
      <div className={cardClass}>
        <StatusTabs current={status ?? ''} />
        <DataTable
          key={status ?? 'all'}
          columns={COLUMNS}
          rows={rows}
          exportName="tutor-requests-export"
          sheetName="Tutor Requests"
          emptyMessage="No tutoring requests found."
        />
      </div>
    </main>
  );
}
