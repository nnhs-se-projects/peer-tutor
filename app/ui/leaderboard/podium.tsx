import { LeaderboardEntry } from '@/app/lib/definitions';

// Progress toward 100 sessions, as a fraction from 0 to 1.
export const progress = (totalSessions: number) => Math.min(totalSessions, 100) / 100;
export const initials = (entry: LeaderboardEntry) => `${entry.firstName[0] ?? ''}${entry.lastName[0] ?? ''}`.toUpperCase();

const PLACES = [
  { order: 'order-2', circle: 'h-40 w-40', block: 'h-32 bg-yellow-400', medal: '' },
  { order: 'order-1', circle: 'h-32 w-32', block: 'h-24 bg-gray-400', medal: '🥈' },
  { order: 'order-3', circle: 'h-32 w-32', block: 'h-16 bg-amber-700', medal: '🥉' },
];

// The top three tutors on a podium: first in the middle with the crown. Each circle fills
// from red to green on the way to 100 sessions.
export default function Podium({ top3 }: { top3: LeaderboardEntry[] }) {
  return (
    <div className="mb-12 flex items-end justify-center gap-8 py-8">
      {top3.map((entry, index) => {
        const place = PLACES[index];
        return (
          <div key={entry.tutorId} className={`flex flex-col items-center ${place.order}`}>
            <div className={`relative mb-4 ${place.circle}`}>
              {index === 0 && (
                <div className="absolute -top-[38px] left-1/2 z-10 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 animate-crown-bounce items-center justify-center text-[2rem]">
                  👑
                </div>
              )}
              <div className="absolute inset-0 overflow-hidden rounded-full border-4 border-red-500">
                <div className="absolute inset-0 bg-red-500" />
                <div className="absolute inset-0 origin-left bg-green-500" style={{ transform: `scaleX(${progress(entry.totalSessions)})` }} />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="z-10 text-3xl font-bold text-white">{initials(entry)}</span>
                </div>
              </div>
            </div>
            <div className="text-lg font-semibold text-tutor-blue">
              {entry.firstName} {entry.lastName}
            </div>
            <div className="mb-4 font-bold text-orange-500">{entry.totalSessions} Sessions</div>
            <div className="relative">
              <div className={`${place.block} w-32 rounded-t-lg shadow-lg transition-all duration-200 hover:scale-105`} />
              <div className="absolute -top-4 left-1/2 -translate-x-1/2">{place.medal}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
