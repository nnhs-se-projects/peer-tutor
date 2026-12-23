import { Metadata } from 'next';
import { requireRole } from '@/app/lib/session';
import { createTutor } from '@/app/lib/actions/tutors';
import ExpertiseForm from '@/app/ui/tutors/expertise-form';
import { cardClass } from '@/app/ui/form-styles';

export const metadata: Metadata = {
  title: 'Add a Tutor',
};

export default async function Page() {
  await requireRole('admin');
  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-center text-4xl font-bold text-white">Add a Tutor</h1>
      <div className={`${cardClass} mx-auto max-w-4xl`}>
        <ExpertiseForm tutor={null} admin action={createTutor} submitLabel="Add Tutor" />
      </div>
    </main>
  );
}
