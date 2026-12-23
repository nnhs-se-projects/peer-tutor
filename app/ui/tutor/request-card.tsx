import { TutoringRequest } from '@/app/lib/definitions';
import { formatDateOnly } from '@/app/lib/dates';

const BADGES = {
  general: 'bg-blue-100 text-blue-800',
  accepted: 'bg-green-100 text-green-800',
};

// One tutoring request, as the legacy tutor page showed it. The buttons go in `children`.
export default function RequestCard({
  request,
  badge,
  children,
}: {
  request: TutoringRequest;
  badge: keyof typeof BADGES;
  children?: React.ReactNode;
}) {
  return (
    <li className="rounded-lg border border-gray-200 p-4 transition-shadow hover:shadow-md">
      <div className="mb-2 flex items-start justify-between">
        <div>
          <span className="text-lg font-bold">
            {request.subject} - {request.className}
          </span>
          <span className={`ml-2 rounded px-2 py-1 text-xs ${BADGES[badge]}`}>{badge}</span>
        </div>
        <span className="text-sm text-gray-500">
          {new Date(request.createdAt).toLocaleDateString('en-US', { timeZone: 'America/Chicago' })}
        </span>
      </div>
      <div className="mb-2 text-gray-700">
        <p>
          <strong>Student:</strong> {request.studentFirstName} {request.studentLastName}
        </p>
        <p>
          <strong>Topic:</strong> {request.topic}
        </p>
        <p>
          <strong>Preferred Date:</strong> {formatDateOnly(request.preferredDate)}
        </p>
        <p>
          <strong>Period:</strong> {request.preferredPeriod}
        </p>
        {request.notes && (
          <p>
            <strong>Notes:</strong> {request.notes}
          </p>
        )}
      </div>
      {children}
    </li>
  );
}
