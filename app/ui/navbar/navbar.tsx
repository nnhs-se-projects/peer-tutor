import Link from 'next/link';
import { Bars3Icon } from '@heroicons/react/24/outline';
import NavLinks from '@/app/ui/navbar/nav-links';
import MobileMenu from '@/app/ui/navbar/mobile-menu';

// The orange navbar from the legacy app. Phase 2 adds the View As menu on the left, shows
// each role only its own links, and makes Logout really sign out.
export default function Navbar() {
  return (
    <nav className="relative z-20 mb-6 rounded-lg bg-orange-500 shadow-lg">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          {/* View As menu (phase 2) */}
          <div className="flex items-center" />

          <div className="hidden flex-wrap items-center justify-center gap-x-6 gap-y-2 md:flex">
            <NavLinks />
          </div>

          <div className="flex items-center gap-2">
            <MobileMenu>
              <summary
                className="list-none rounded-lg p-2 text-white hover:bg-white/10 [&::-webkit-details-marker]:hidden"
                aria-label="Menu"
              >
                <Bars3Icon className="h-6 w-6" />
              </summary>
              <div className="absolute inset-x-0 top-full space-y-2 rounded-b-lg bg-orange-500 p-3 shadow-inner">
                <NavLinks mobile />
                <Link
                  href="/login"
                  className="block rounded px-3 py-2 text-white hover:bg-red-600"
                >
                  Logout
                </Link>
              </div>
            </MobileMenu>

            <Link
              href="/login"
              className="hidden items-center gap-2 rounded-lg px-4 py-2 font-medium text-white transition-all duration-200 ease-in-out hover:scale-105 hover:bg-red-600 hover:shadow-md md:flex"
            >
              Logout
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
