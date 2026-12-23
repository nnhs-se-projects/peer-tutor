import Link from 'next/link';
import { Metadata } from 'next';
import { requireRole } from '@/app/lib/session';
import { cardClass } from '@/app/ui/form-styles';

export const metadata: Metadata = {
  title: 'Tutor Leader Resources',
};

// The lead home. ?saved=4 is where saving attendance lands.
export default async function Page(props: { searchParams: Promise<{ saved?: string }> }) {
  await requireRole('lead');
  const { saved } = await props.searchParams;

  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-center text-4xl font-bold text-white">Tutor Leader Resources</h1>
      {saved && ['4', '5', '6'].includes(saved) && (
        <p role="status" className="mb-6 rounded-lg bg-green-100 px-4 py-3 text-center font-medium text-green-800">
          ✅ Attendance saved for Period {saved}.
        </p>
      )}
      <div className={cardClass}>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Link
            href="/lead/attendance"
            className="flex w-full items-center justify-center rounded-lg bg-blue-500 px-4 py-3 font-bold text-white transition duration-200 hover:bg-blue-600"
          >
            Attendance Tracker
          </Link>
          <Link
            href="/lead/notifications"
            className="flex w-full items-center justify-center rounded-lg bg-indigo-500 px-4 py-3 font-bold text-white transition duration-200 hover:bg-indigo-600"
          >
            Send Notification Email
          </Link>
        </div>
      </div>
    </main>
  );
}
