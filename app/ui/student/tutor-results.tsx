import { fetchActiveTutorsForClass } from '@/app/lib/data/tutors';
import { classInDepartment } from '@/app/lib/courses';

// The active tutors who list the chosen class.
export default async function TutorResults({ subject, className }: { subject: string; className: string }) {
  if (!subject && !className) return null;
  if (!classInDepartment(subject, className)) {
    return <p className="mt-4 text-red-500">Please select both a subject and class.</p>;
  }

  const tutors = await fetchActiveTutorsForClass(className);
  if (tutors.length === 0) {
    return <p className="mt-4 text-center text-gray-500">No tutors available for this subject/class.</p>;
  }

  return (
    <ul className="mt-4 space-y-4">
      {tutors.map((tutor) => (
        <li key={tutor._id} className="rounded-lg border border-gray-200 bg-gray-50 p-4">
          <div className="font-bold text-gray-800">
            {tutor.firstName} {tutor.lastName}
          </div>
          <div className="text-sm text-gray-600">Grade: {tutor.grade}</div>
          <div className="text-sm text-gray-600">Lunch Period: {tutor.lunchPeriod}</div>
          <div className="text-sm text-gray-600">Available: {tutor.daysAvailable.join(', ') || 'No days set'}</div>
        </li>
      ))}
    </ul>
  );
}
