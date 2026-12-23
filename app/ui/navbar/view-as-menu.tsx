import { ChevronDownIcon } from '@heroicons/react/20/solid';
import { setViewAs } from '@/app/lib/actions/view-as';
import { ROLE_LABELS } from '@/app/lib/roles';
import { CurrentUser } from '@/app/lib/session';
import { ROLE_ICONS } from '@/app/ui/navbar/links';
import MenuDetails from '@/app/ui/navbar/menu-details';

const itemClass =
  'block w-full whitespace-nowrap px-3 py-2 text-left text-sm text-gray-700 hover:bg-purple-100';

// "View As" for leads, teachers, admins and developers: see the app as a role below your
// own, and go back. Each choice is a small form, so it works without JavaScript.
export default function ViewAsMenu({ user }: { user: CurrentUser }) {
  const viewingAs = user.role !== user.realRole;
  const options = user.viewAsRoles.filter((role) => role !== user.role);
  if (!viewingAs && options.length === 0) return null;

  return (
    <MenuDetails className="relative">
      <summary className="flex cursor-pointer list-none items-center gap-1 whitespace-nowrap rounded bg-purple-700 px-2 py-1 text-xs font-medium text-white transition-colors hover:bg-purple-800 [&::-webkit-details-marker]:hidden">
        🛠️ {viewingAs ? `Viewing as ${ROLE_LABELS[user.role]}` : 'View As'}
        <ChevronDownIcon className="h-3 w-3" />
      </summary>
      <div className="absolute left-0 top-full z-50 mt-1 min-w-32 rounded-lg border border-gray-200 bg-white py-1 shadow-xl">
        {viewingAs && (
          <form action={setViewAs.bind(null, null)}>
            <button className={itemClass}>↩️ Back to {ROLE_LABELS[user.realRole]}</button>
          </form>
        )}
        {viewingAs && options.length > 0 && <hr className="my-1 border-gray-200" />}
        {options.map((role) => (
          <form key={role} action={setViewAs.bind(null, role)}>
            <button className={itemClass}>
              {ROLE_ICONS[role]} {ROLE_LABELS[role]}
            </button>
          </form>
        ))}
      </div>
    </MenuDetails>
  );
}
