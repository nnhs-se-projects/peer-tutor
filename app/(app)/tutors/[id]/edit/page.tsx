import { Metadata } from 'next';
import Placeholder from '@/app/ui/placeholder';

export const metadata: Metadata = {
  title: 'Edit Tutor',
};

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const id = params.id;

  return (
    <Placeholder
      title="Edit Tutor"
      phase={5}
      description={`Admins edit tutor ${id}, including marking them inactive.`}
    />
  );
}
