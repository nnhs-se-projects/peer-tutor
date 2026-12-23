import Link from 'next/link';
import clsx from 'clsx';

const TABS = [
  { label: 'All', status: '' },
  { label: 'Pending', status: 'pending' },
  { label: 'Accepted', status: 'accepted' },
  { label: 'Declined', status: 'declined' },
  { label: 'Completed', status: 'completed' },
];

// The status tabs on the admin requests page: links that set ?status=.
export default function StatusTabs({ current }: { current: string }) {
  return (
    <nav aria-label="Request status" className="mb-4 flex flex-wrap gap-2">
      {TABS.map((tab) => (
        <Link
          key={tab.label}
          href={tab.status ? `/admin/requests?status=${tab.status}` : '/admin/requests'}
          aria-current={current === tab.status ? 'page' : undefined}
          className={clsx(
            'rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
            current === tab.status ? 'border-tutor-orange bg-tutor-orange text-white' : 'border-gray-300 bg-white text-gray-700 hover:bg-orange-50',
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
