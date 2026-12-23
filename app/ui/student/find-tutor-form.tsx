import Form from 'next/form';
import SubjectClassSelect from '@/app/ui/student/subject-class-select';

// "Find a tutor": a GET form, so the choice lands in the URL (?subject=&class=) and the
// page lists the tutors for it. next/form keeps it a client-side navigation.
export default function FindTutorForm({ subject, className }: { subject: string; className: string }) {
  return (
    <Form action="/student" className="space-y-4">
      <SubjectClassSelect idPrefix="find" classField="class" defaultSubject={subject} defaultClass={className} />
      <button className="w-full rounded-lg bg-orange-500 px-4 py-2 font-medium text-white transition-colors hover:bg-orange-600">
        Find Available Tutors
      </button>
    </Form>
  );
}
