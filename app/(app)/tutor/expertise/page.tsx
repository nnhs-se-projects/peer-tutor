import { Metadata } from 'next';
import { requireRole } from '@/app/lib/session';
import { fetchTutorByEmail } from '@/app/lib/data/tutors';
import ExpertiseForm from '@/app/ui/tutors/expertise-form';
import { cardClass } from '@/app/ui/form-styles';

export const metadata: Metadata = {
  title: 'Tutor Expertise Form',
};

export default async function Page() {
  const user = await requireRole('tutor');
  const tutor = await fetchTutorByEmail(user.email);

  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-center text-4xl font-bold text-white">Tutor Expertise Form</h1>
      <div className={`${cardClass} mx-auto max-w-4xl`}>
        <ExpertiseForm tutor={tutor} email={user.email} />
      </div>
    </main>
  );
}
