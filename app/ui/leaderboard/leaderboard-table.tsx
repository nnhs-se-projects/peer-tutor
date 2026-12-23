import Image from 'next/image';
import { LeaderboardEntry } from '@/app/lib/definitions';
import { initials, progress } from '@/app/ui/leaderboard/podium';

// The top 15, each with a progress bar toward 100 sessions and the running huskie.
export default function LeaderboardTable({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full font-sans">
        <tbody className="divide-y divide-gray-100">
          {entries.map((entry, index) => {
            const percent = Math.round(progress(entry.totalSessions) * 100);
            return (
              <tr
                key={entry.tutorId}
                className="relative bg-[#b6dcf8] transition-all duration-200 even:bg-[#8dccf8] hover:z-10 hover:scale-[1.015] hover:!bg-[#ff9800] hover:shadow-[0_4px_16px_rgba(255,136,0,0.18),0_1.5px_6px_rgba(13,71,161,0.10)]"
              >
                <td className="w-16 whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-900">{index + 1}</td>
                <td className="w-1/4 whitespace-nowrap px-6 py-4">
                  <div className="flex items-center">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-200">
                      <span className="text-sm font-medium text-gray-600">{initials(entry)}</span>
                    </div>
                    <div className="ml-4">
                      <div className="text-sm font-medium text-gray-900">
                        {entry.firstName} {entry.lastName}
                      </div>
                      <div className="text-sm text-gray-500">{entry.totalSessions} sessions</div>
                    </div>
                  </div>
                </td>
                <td className="w-1/2 whitespace-nowrap px-6 py-4">
                  <div className="relative h-2 w-full rounded-full bg-red-500">
                    <div className="h-2 rounded-full bg-green-500" style={{ width: `${percent}%` }} />
                    <Image
                      src="/img/huskie-leaderboard.png"
                      alt=""
                      width={24}
                      height={24}
                      className="absolute -top-2 h-6 w-6 -translate-x-1/2"
                      style={{ left: `${percent}%` }}
                    />
                  </div>
                </td>
                <td className="w-32 whitespace-nowrap px-6 py-4 text-right text-sm text-gray-900">{entry.totalSessions}/100</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
