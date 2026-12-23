import { Bars3Icon } from '@heroicons/react/24/outline';
import { signOutUser } from '@/app/lib/actions/auth';
import { CurrentUser } from '@/app/lib/session';
import NavLinks from '@/app/ui/navbar/nav-links';
import MenuDetails from '@/app/ui/navbar/menu-details';
import ViewAsMenu from '@/app/ui/navbar/view-as-menu';

// The orange navbar from the legacy app: View As on the left, the role's links in the
// middle, and Logout on the right (a menu on small screens).
export default function Navbar({ user }: { user: CurrentUser }) {
  return (
    <nav className="relative z-20 mb-6 rounded-lg bg-orange-500 shadow-lg">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center">
            <ViewAsMenu user={user} />
          </div>

          <div className="hidden flex-wrap items-center justify-center gap-x-6 gap-y-2 md:flex">
            <NavLinks role={user.role} />
          </div>

          <div className="flex items-center gap-2">
            <MenuDetails className="md:hidden">
              <summary
                className="list-none rounded-lg p-2 text-white hover:bg-white/10 [&::-webkit-details-marker]:hidden"
                aria-label="Menu"
              >
                <Bars3Icon className="h-6 w-6" />
              </summary>
              <div className="absolute inset-x-0 top-full space-y-2 rounded-b-lg bg-orange-500 p-3 shadow-inner">
                {user.realRole === 'developer' && (
                  <div className="mb-2 text-sm font-medium text-white">Developer View</div>
                )}
                <NavLinks role={user.role} mobile />
                <form action={signOutUser}>
                  <button className="block w-full rounded px-3 py-2 text-left text-white hover:bg-red-600">
                    Logout
                  </button>
                </form>
              </div>
            </MenuDetails>

            <form action={signOutUser} className="hidden md:block">
              <button className="flex items-center gap-2 rounded-lg px-4 py-2 font-medium text-white transition-all duration-200 ease-in-out hover:scale-105 hover:bg-red-600 hover:shadow-md">
                Logout
              </button>
            </form>
          </div>
        </div>
      </div>
    </nav>
  );
}
