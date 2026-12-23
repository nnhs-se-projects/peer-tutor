'use client';

import { useState, useTransition } from 'react';
import { updateAttendanceStatuses } from '@/app/lib/actions/attendance';
import { AttendanceRecord, FormState } from '@/app/lib/definitions';
import { ATTENDANCE_STATUSES } from '@/app/lib/attendance';
import { FormMessage } from '@/app/ui/field-errors';

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// A saved day's entries, each with a status select. Save Changes sends only the entries
// that changed, each by its _id.
export default function RecordEditor({ record }: { record: AttendanceRecord }) {
  const [statuses, setStatuses] = useState<Record<string, string>>(() =>
    Object.fromEntries(record.entries.map((entry) => [entry._id, entry.status])),
  );
  const [result, setResult] = useState<FormState>({});
  const [isPending, startTransition] = useTransition();

  const changes = record.entries
    .filter((entry) => statuses[entry._id] !== entry.status)
    .map((entry) => ({ entryId: entry._id, status: statuses[entry._id] }));

  const save = () =>
    startTransition(async () => {
      setResult(await updateAttendanceStatuses(record._id, changes));
    });

  if (record.entries.length === 0) {
    return <p className="py-4 text-center italic text-gray-500">No tutor records found in this attendance entry.</p>;
  }
  return (
    <div>
      <table className="w-full border-collapse border border-gray-300 text-left text-sm">
        <thead>
          <tr className="bg-orange-100">
            <th className="border border-gray-300 px-4 py-2">Tutor ID</th>
            <th className="border border-gray-300 px-4 py-2">Name</th>
            <th className="border border-gray-300 px-4 py-2">Email</th>
            <th className="border border-gray-300 px-4 py-2">Status</th>
          </tr>
        </thead>
        <tbody>
          {record.entries.map((entry) => (
            <tr key={entry._id}>
              <td className="border border-gray-300 px-4 py-2">{entry.studentId || 'N/A'}</td>
              <td className="border border-gray-300 px-4 py-2">
                {entry.firstName} {entry.lastName}
                {entry.futureMakeup && <span className="ml-2 text-xs text-gray-500">(future makeup)</span>}
              </td>
              <td className="border border-gray-300 px-4 py-2">{entry.email || 'N/A'}</td>
              <td className="border border-gray-300 px-4 py-2">
                <select
                  value={statuses[entry._id]}
                  onChange={(event) => setStatuses((current) => ({ ...current, [entry._id]: event.target.value }))}
                  aria-label={`Status for ${entry.firstName} ${entry.lastName}`}
                  className="rounded border border-gray-300 px-2 py-1 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  {ATTENDANCE_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {capitalize(status)}
                    </option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4 flex items-center gap-4">
        <button
          type="button"
          onClick={save}
          disabled={changes.length === 0 || isPending}
          className="rounded-lg bg-orange-500 px-6 py-2 font-semibold text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-gray-400"
        >
          {isPending ? 'Saving...' : 'Save Changes'}
        </button>
        {changes.length > 0 && !isPending && (
          <span className="text-sm text-gray-500">
            {changes.length} unsaved change{changes.length > 1 ? 's' : ''}
          </span>
        )}
      </div>
      <div className="mt-3">
        <FormMessage ok={result.ok} message={changes.length === 0 ? result.message : null} />
      </div>
    </div>
  );
}
