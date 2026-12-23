'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';

// The navbar's links, with the legacy labels and emoji. Phase 2 shows each role only its
// own links, in the legacy order; until then, every link is shown.
const links = [
  { name: 'Admin Home', href: '/admin', icon: '⭐' },
  { name: 'User Roles', href: '/admin/users', icon: '👥' },
  { name: 'Tutor Requests', href: '/admin/requests', icon: '📩' },
  { name: 'Attendance', href: '/admin/attendance', icon: '📊' },
  { name: 'Teacher Home', href: '/teacher', icon: '🍎' },
  { name: 'Lead Home', href: '/lead', icon: '🏆' },
  { name: 'Tutor Home', href: '/tutor', icon: '📚' },
  { name: 'Student Home', href: '/student', icon: '✏️' },
  { name: 'Session Table', href: '/sessions', icon: '🗂️' },
  { name: 'Tutor Table', href: '/tutors', icon: '📋' },
  { name: 'Leaderboard', href: '/leaderboard', icon: '🏅' },
];

export default function NavLinks({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  return (
    <>
      {links.map((link) => {
        const active = pathname === link.href;
        if (mobile) {
          return (
            <Link
              key={link.href}
              href={link.href}
              className={clsx(
                'block rounded px-3 py-2 hover:bg-white/90 hover:text-orange-500',
                active ? 'bg-white/90 text-orange-500' : 'text-white',
              )}
            >
              {link.icon} <span className="ml-2">{link.name}</span>
            </Link>
          );
        }
        return (
          <Link
            key={link.href}
            href={link.href}
            className={clsx(
              'group flex items-center gap-2 rounded-lg px-4 py-2 font-medium transition-all duration-200 ease-in-out hover:scale-105 hover:bg-white/90 hover:text-orange-500 hover:shadow-md',
              active ? 'bg-white/90 text-orange-500 shadow-md' : 'text-white',
            )}
          >
            <span className="text-xl transition-transform group-hover:scale-110">
              {link.icon}
            </span>
            <span className="relative after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-0 after:bg-orange-500 after:transition-all group-hover:after:w-full">
              {link.name}
            </span>
          </Link>
        );
      })}
    </>
  );
}
