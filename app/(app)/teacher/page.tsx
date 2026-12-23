import Link from 'next/link';
import { Metadata } from 'next';
import { requireRole } from '@/app/lib/session';
import { cardClass } from '@/app/ui/form-styles';

export const metadata: Metadata = {
  title: 'Teacher Resources',
};

const buttonClass =
  'flex w-full items-center justify-center rounded-lg bg-blue-500 px-4 py-3 font-bold text-white transition duration-200 hover:bg-blue-600';

export default async function Page() {
  await requireRole('teacher');
  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-center text-4xl font-bold text-white">Teacher Resources</h1>
      <div className={cardClass}>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Link href="/tutors" className={buttonClass}>
            Tutor Database Table
          </Link>
          <Link href="/sessions" className={buttonClass}>
            Session Database Table
          </Link>
        </div>
      </div>
    </main>
  );
}
