import Link from 'next/link';
import { Metadata } from 'next';
import { setViewAs } from '@/app/lib/actions/view-as';
import { ROLE_HOME, ROLE_LABELS } from '@/app/lib/roles';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Access denied',
};

// Where requireRole() sends someone whose role can't open a page or use an action.
// ?reason=view-as means their own role could have, but View As is in the way.
export default async function Page(props: { searchParams: Promise<{ reason?: string }> }) {
  const user = await requireRole('student');
  const { reason } = await props.searchParams;
  const blockedByViewAs = reason === 'view-as' && user.role !== user.realRole;

  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-center text-4xl font-bold text-white">Access denied</h1>
      <div className="w-full rounded-lg bg-white/95 p-6 shadow-lg">
        {blockedByViewAs ? (
          <>
            <p className="text-gray-700">
              You can&apos;t do that in View As. Use the View As menu to go back to your own role.
            </p>
            <form action={setViewAs.bind(null, null)} className="mt-6">
              <button className="rounded-lg bg-purple-700 px-4 py-3 font-bold text-white transition duration-200 hover:bg-purple-800">
                ↩️ Back to {ROLE_LABELS[user.realRole]}
              </button>
            </form>
          </>
        ) : (
          <>
            <p className="text-gray-700">You do not have permission to see that page.</p>
            <Link
              href={ROLE_HOME[user.role]}
              className="mt-6 inline-block rounded-lg bg-blue-500 px-4 py-3 font-bold text-white transition duration-200 hover:bg-blue-600"
            >
              Go to your home page
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
