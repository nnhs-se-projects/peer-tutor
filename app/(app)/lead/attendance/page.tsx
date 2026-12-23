import { Metadata } from 'next';
import { requireRole } from '@/app/lib/session';
import { fetchActiveTutors, fetchTutorByEmail } from '@/app/lib/data/tutors';
import { fetchAttendanceRecord, fetchDaysMissed } from '@/app/lib/data/attendance';
import { AttendanceEntryView } from '@/app/lib/definitions';
import { LUNCH_PERIODS, LunchPeriod } from '@/app/lib/courses';
import { formatDateOnly, todayInSchoolZone, weekdayInSchoolZone } from '@/app/lib/dates';
import AttendanceForm from '@/app/ui/attendance/attendance-form';

export const metadata: Metadata = {
  title: 'Attendance Tracker',
};

export default async function Page() {
  const user = await requireRole('lead');
  const today = todayInSchoolZone();
  const [tutors, daysMissed, ownTutor, ...records] = await Promise.all([
    fetchActiveTutors(),
    fetchDaysMissed(),
    fetchTutorByEmail(user.email),
    ...LUNCH_PERIODS.map((period) => fetchAttendanceRecord(today, period)),
  ]);

  // Today's saved marks for each lunch period, so the form shows them.
  const saved: Partial<Record<LunchPeriod, AttendanceEntryView[]>> = {};
  LUNCH_PERIODS.forEach((period, i) => {
    const record = records[i] as Awaited<ReturnType<typeof fetchAttendanceRecord>>;
    if (record) saved[period] = record.entries;
  });

  return (
    <main className="mx-auto w-full max-w-[1400px] px-4 py-8">
      <h1 className="mb-2 text-center text-4xl font-bold text-white">Tutor Attendance Tracker</h1>
      <AttendanceForm
        tutors={tutors.map((tutor) => ({
          _id: tutor._id,
          firstName: tutor.firstName,
          lastName: tutor.lastName,
          lunchPeriod: tutor.lunchPeriod,
          daysAvailable: tutor.daysAvailable,
          daysMissed: daysMissed[tutor._id] ?? 0,
        }))}
        todayName={weekdayInSchoolZone()}
        todayLabel={formatDateOnly(today, { month: 'long', day: 'numeric', year: 'numeric' })}
        // A lead opens on their own lunch period, which also shows what they saved today.
        defaultLunch={(ownTutor?.lunchPeriod ?? 4) as LunchPeriod}
        saved={saved}
      />
    </main>
  );
}
