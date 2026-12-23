import Link from 'next/link';
import { Metadata } from 'next';
import { requireRole } from '@/app/lib/session';
import { fetchTutorByEmail } from '@/app/lib/data/tutors';
import { fetchClaimedRequests } from '@/app/lib/data/requests';
import { todayInSchoolZone } from '@/app/lib/dates';
import SessionForm from '@/app/ui/tutor/session-form';
import { cardClass } from '@/app/ui/form-styles';

export const metadata: Metadata = {
  title: 'Tutor Session Form',
};

// Log a session. ?request=<id> fills the form in from one of the tutor's claimed requests.
export default async function Page(props: { searchParams: Promise<{ request?: string }> }) {
  const user = await requireRole('tutor');
  const { request } = await props.searchParams;
  const tutor = await fetchTutorByEmail(user.email);
  const requests = tutor ? await fetchClaimedRequests(tutor._id) : [];

  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-center text-4xl font-bold text-white">Tutor Session Form</h1>
      <div className={`${cardClass} mx-auto max-w-4xl`}>
        {tutor ? (
          <SessionForm tutor={tutor} requests={requests} initialRequestId={request ?? ''} today={todayInSchoolZone()} />
        ) : (
          <p className="text-gray-700">
            There is no tutor record for the account you signed in with, so sessions can&apos;t be logged yet. Fill
            out the{' '}
            <Link href="/tutor/expertise" className="text-blue-600 underline">
              expertise form
            </Link>{' '}
            first.
          </p>
        )}
      </div>
    </main>
  );
}
