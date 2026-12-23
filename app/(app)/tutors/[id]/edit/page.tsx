import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { requireRole } from '@/app/lib/session';
import { fetchTutorById } from '@/app/lib/data/tutors';
import { updateTutor } from '@/app/lib/actions/tutors';
import ExpertiseForm from '@/app/ui/tutors/expertise-form';
import { cardClass } from '@/app/ui/form-styles';

export const metadata: Metadata = {
  title: 'Edit Tutor',
};

export default async function Page(props: { params: Promise<{ id: string }> }) {
  await requireRole('admin');
  const { id } = await props.params;
  const tutor = await fetchTutorById(id);
  if (!tutor) notFound();

  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-center text-4xl font-bold text-white">
        Edit {tutor.firstName} {tutor.lastName}
      </h1>
      <div className={`${cardClass} mx-auto max-w-4xl`}>
        <ExpertiseForm tutor={tutor} admin action={updateTutor.bind(null, tutor._id)} submitLabel="Save Tutor" />
      </div>
    </main>
  );
}
