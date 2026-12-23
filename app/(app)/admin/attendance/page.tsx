import Form from 'next/form';
import { Metadata } from 'next';
import { requireRole } from '@/app/lib/session';
import { fetchAttendanceRecord } from '@/app/lib/data/attendance';
import { fetchSemesterStart } from '@/app/lib/data/settings';
import { isLunchPeriod, LUNCH_PERIODS } from '@/app/lib/courses';
import { formatDateOnly, parseDateOnly, todayInSchoolZone } from '@/app/lib/dates';
import RecordEditor from '@/app/ui/attendance/record-editor';
import SemesterForm from '@/app/ui/attendance/semester-form';
import { cardClass, inputClass, labelClass } from '@/app/ui/form-styles';

export const metadata: Metadata = {
  title: 'Admin Attendance',
};

// Fix a saved day's statuses (?date=&lunch=), and start a new semester.
export default async function Page(props: { searchParams: Promise<{ date?: string; lunch?: string }> }) {
  await requireRole('admin');
  const searchParams = await props.searchParams;
  const today = todayInSchoolZone();
  const date = parseDateOnly(searchParams.date ?? '') ? searchParams.date! : today;
  const lunch = Number(searchParams.lunch);
  const lunchPeriod = isLunchPeriod(lunch) ? lunch : null;
  const [record, semesterStart] = await Promise.all([
    lunchPeriod ? fetchAttendanceRecord(date, lunchPeriod) : null,
    fetchSemesterStart(),
  ]);

  return (
    <main className="container mx-auto space-y-8 px-4 py-8">
      <h1 className="text-center text-4xl font-bold text-white">Admin Attendance</h1>
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-6 md:grid-cols-[300px_1fr]">
        <section className={cardClass}>
          <h2 className="mb-4 text-xl font-bold text-gray-800">Select Filters</h2>
          <Form action="/admin/attendance" className="space-y-4">
            <div>
              <label htmlFor="date" className={labelClass}>
                Select Date
              </label>
              <input id="date" name="date" type="date" defaultValue={date} className={inputClass} />
            </div>
            <div>
              <label htmlFor="lunch" className={labelClass}>
                Select Lunch Period
              </label>
              <select id="lunch" name="lunch" defaultValue={lunchPeriod ?? ''} className={inputClass}>
                <option value="">Select a period</option>
                {LUNCH_PERIODS.map((period) => (
                  <option key={period} value={period}>
                    Period {period}
                  </option>
                ))}
              </select>
            </div>
            <button className="w-full rounded-lg bg-orange-500 px-4 py-2 font-semibold text-white hover:bg-orange-600">Search Attendance</button>
          </Form>
        </section>
        <section className={cardClass}>
          <h2 className="mb-4 text-xl font-bold text-gray-800">Attendance Records</h2>
          {!lunchPeriod ? (
            <p className="py-8 text-center italic text-gray-500">Select a date and lunch period to see its attendance.</p>
          ) : !record ? (
            <p className="py-8 text-center italic text-gray-500">There is no data for that selected date and lunch period.</p>
          ) : (
            <>
              <div className="mb-4 text-gray-700">
                <p>
                  <strong>Date:</strong> {formatDateOnly(record.date, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
                <p>
                  <strong>Lunch Period:</strong> {record.lunchPeriod}
                </p>
                <p>
                  <strong>Total Tutors:</strong> {record.entries.length}
                </p>
              </div>
              <RecordEditor key={record._id} record={record} />
            </>
          )}
        </section>
      </div>
      <section className={`${cardClass} mx-auto max-w-[1200px]`}>
        <h2 className="mb-4 text-xl font-bold text-gray-800">Semester</h2>
        <SemesterForm semesterStart={semesterStart} today={today} />
      </section>
    </main>
  );
}
