import { Suspense } from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { requireRole } from '@/app/lib/session';
import { fetchTutorByEmail } from '@/app/lib/data/tutors';
import { fetchClaimedRequests, fetchOpenRequestsForTutor } from '@/app/lib/data/requests';
import { Tutor } from '@/app/lib/definitions';
import RequestCard from '@/app/ui/tutor/request-card';
import ClaimRequestForm from '@/app/ui/tutor/claim-request-form';
import { RequestListSkeleton } from '@/app/ui/skeletons';
import { cardClass } from '@/app/ui/form-styles';

export const metadata: Metadata = {
  title: 'Tutor Resources',
};

const buttonClass =
  'flex w-full items-center justify-center rounded-lg bg-blue-500 px-4 py-3 font-bold text-white transition duration-200 hover:bg-blue-600';

export default async function Page(props: { searchParams: Promise<{ claimed?: string }> }) {
  const user = await requireRole('tutor');
  const { claimed } = await props.searchParams;
  const tutor = await fetchTutorByEmail(user.email);

  return (
    <main className="mx-auto w-full max-w-[1600px] px-4 py-8">
      <h1 className="mb-8 text-center text-4xl font-bold text-white">Tutor Resources</h1>
      {claimed && (
        <p role="status" className="mb-6 rounded-lg bg-green-100 px-4 py-3 text-green-800">
          You took the request. The student has been emailed. It&apos;s under My Requests until you log the session.
        </p>
      )}
      <div className={`${cardClass} mb-6`}>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Link href="/tutor/sessions/new" className={buttonClass}>
            Session Form
          </Link>
          <Link href="/tutor/expertise" className={buttonClass}>
            Expertise Form
          </Link>
          <Link href="/tutor/attendance" className={`${buttonClass} md:col-span-2`}>
            Tutor Attendance
          </Link>
        </div>
      </div>

      {tutor ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <section className={cardClass}>
            <h2 className="mb-1 text-2xl font-bold text-gray-800">My Requests</h2>
            <p className="mb-4 text-sm text-gray-600">Requests you have taken. Log the session when it&apos;s done.</p>
            <Suspense fallback={<RequestListSkeleton />}>
              <MyRequests tutor={tutor} />
            </Suspense>
          </section>
          <section className={cardClass}>
            <h2 className="mb-1 text-2xl font-bold text-gray-800">General Request Board</h2>
            <p className="mb-4 text-sm text-gray-600">Open requests that match classes in your expertise list.</p>
            <Suspense fallback={<RequestListSkeleton />}>
              <RequestBoard tutor={tutor} />
            </Suspense>
          </section>
        </div>
      ) : (
        <div className={cardClass}>
          <p className="text-gray-700">
            There is no tutor record for the account you signed in with, so you can&apos;t take requests or log
            sessions yet. Fill out the{' '}
            <Link href="/tutor/expertise" className="text-blue-600 underline">
              expertise form
            </Link>{' '}
            first.
          </p>
        </div>
      )}
    </main>
  );
}

async function MyRequests({ tutor }: { tutor: Tutor }) {
  const requests = await fetchClaimedRequests(tutor._id);
  if (requests.length === 0) return <p className="py-4 text-center text-gray-500">You haven&apos;t taken any requests.</p>;
  return (
    <ul className="space-y-4">
      {requests.map((request) => (
        <RequestCard key={request._id} request={request} badge="accepted">
          <Link
            href={`/tutor/sessions/new?request=${request._id}`}
            className="mt-3 inline-block rounded-lg bg-green-600 px-4 py-2 text-white transition-colors hover:bg-green-700"
          >
            Log this session
          </Link>
        </RequestCard>
      ))}
    </ul>
  );
}

async function RequestBoard({ tutor }: { tutor: Tutor }) {
  const requests = await fetchOpenRequestsForTutor(tutor);
  if (requests.length === 0) {
    return <p className="py-4 text-center text-gray-500">No open general requests match your expertise right now.</p>;
  }
  return (
    <ul className="space-y-4">
      {requests.map((request) => (
        <RequestCard key={request._id} request={request} badge="general">
          <ClaimRequestForm requestId={request._id} />
        </RequestCard>
      ))}
    </ul>
  );
}
