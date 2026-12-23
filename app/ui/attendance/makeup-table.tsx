'use client';

import clsx from 'clsx';
import { AttendanceTutor } from '@/app/lib/definitions';

export type Makeup = { future: boolean; date: string };

// Makeups for the lunch period: tutors who aren't scheduled today. It lists those with
// days missed above 0, anyone matching the name search (to log a makeup ahead of a
// planned absence), and anyone already chosen. "Future" records a makeup done before an
// absence, with that absence's date.
export default function MakeupTable({
  tutors,
  makeups,
  search,
  onSearch,
  onToggle,
  onFuture,
}: {
  tutors: AttendanceTutor[];
  makeups: Record<string, Makeup>;
  search: string;
  onSearch: (value: string) => void;
  onToggle: (tutorId: string) => void;
  onFuture: (tutorId: string, makeup: Makeup | null) => void;
}) {
  const query = search.trim().toLowerCase();
  const shown = tutors.filter((tutor) => {
    const matches = !query || `${tutor.firstName} ${tutor.lastName}`.toLowerCase().includes(query);
    return makeups[tutor._id] || (matches && (tutor.daysMissed > 0 || query !== ''));
  });

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <input
          type="search"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Search tutor name for future makeup"
          aria-label="Search tutor by name in makeup attendance"
          className="w-full max-w-[380px] rounded-lg border border-blue-300 bg-white px-3 py-2 text-sm focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/20"
        />
      </div>
      <div className="overflow-x-auto rounded-lg shadow">
        <table className="min-w-full bg-white text-left text-sm">
          <thead className="bg-[#1565c0] text-white">
            <tr>
              <th className="px-4 py-3">First Name</th>
              <th className="px-4 py-3">Last Name</th>
              <th className="px-4 py-3">Days Missed</th>
              <th className="min-w-[120px] px-4 py-3">Makeup</th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-4 text-center text-gray-500">
                  {query ? 'No tutors matched your search for this lunch period' : 'No tutors need makeup for this lunch period'}
                </td>
              </tr>
            ) : (
              shown.map((tutor) => {
                const makeup = makeups[tutor._id];
                return (
                  <tr key={tutor._id} className="border-t border-gray-100 odd:bg-[#f0f4fa]">
                    <td className="px-4 py-2">{tutor.firstName}</td>
                    <td className="px-4 py-2">{tutor.lastName}</td>
                    <td className="px-4 py-2">{tutor.daysMissed}</td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-pressed={!!makeup}
                          aria-label={`Makeup for ${tutor.firstName} ${tutor.lastName}`}
                          onClick={() => onToggle(tutor._id)}
                          className={clsx(
                            'h-[58px] w-[58px] rounded-[10px] font-bold transition-all hover:-translate-y-0.5 hover:shadow-lg',
                            makeup ? 'bg-[#2196f3] text-white shadow-[0_0_0_3px_rgba(33,150,243,0.4)] hover:bg-tutor-sky' : 'bg-gray-300 text-gray-600',
                          )}
                        >
                          M
                        </button>
                        <label className="flex items-center gap-1 text-sm">
                          <input
                            type="checkbox"
                            checked={makeup?.future ?? false}
                            onChange={(event) => onFuture(tutor._id, event.target.checked ? { future: true, date: makeup?.date ?? '' } : makeup ? { ...makeup, future: false } : null)}
                          />
                          Future
                        </label>
                        {makeup?.future && (
                          <input
                            type="date"
                            value={makeup.date}
                            onChange={(event) => onFuture(tutor._id, { future: true, date: event.target.value })}
                            aria-label={`Date of ${tutor.firstName}'s planned absence`}
                            className="max-w-[170px] rounded border border-gray-300 px-2 py-1"
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
