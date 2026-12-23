import { Suspense } from 'react';
import { Metadata } from 'next';
import { requireRole } from '@/app/lib/session';
import { todayInSchoolZone } from '@/app/lib/dates';
import FindTutorForm from '@/app/ui/student/find-tutor-form';
import TutorResults from '@/app/ui/student/tutor-results';
import RequestForm from '@/app/ui/student/request-form';

export const metadata: Metadata = {
  title: 'Student Resources',
};

export default async function Page(props: { searchParams: Promise<{ subject?: string; class?: string }> }) {
  await requireRole('student');
  const searchParams = await props.searchParams;
  const subject = searchParams.subject ?? '';
  const className = searchParams.class ?? '';

  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-center text-4xl font-bold text-white">Student Resources</h1>
      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-lg bg-white p-6 shadow-lg transition-all hover:shadow-xl">
          <h2 className="mb-4 text-2xl font-bold text-orange-600">Find a Tutor</h2>
          <FindTutorForm subject={subject} className={className} />
          <Suspense key={`${subject}|${className}`} fallback={<p className="mt-4 text-center text-gray-500">Searching for tutors...</p>}>
            <TutorResults subject={subject} className={className} />
          </Suspense>
        </section>
        <section className="rounded-lg bg-white p-6 shadow-lg transition-all hover:shadow-xl">
          <h2 className="mb-4 text-2xl font-bold text-orange-600">Request Tutoring</h2>
          <RequestForm today={todayInSchoolZone()} />
        </section>
      </div>
    </main>
  );
}
