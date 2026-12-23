// The navbar's links for each role, with the legacy labels, emoji and order. The first
// link is the role's home page (ROLE_HOME in roles.ts). No 'use client' here, so both the
// links (a client component) and the View As menu (a server component) can use it.
import { Role } from '@/app/lib/roles';

export type NavLink = { name: string; href: string; icon: string };

const LEADERBOARD: NavLink = { name: 'Leaderboard', href: '/leaderboard', icon: '🏅' };
const STUDENT_HOME: NavLink = { name: 'Student Home', href: '/student', icon: '✏️' };
const TUTOR_HOME: NavLink = { name: 'Tutor Home', href: '/tutor', icon: '📚' };
const TUTOR_TABLE: NavLink = { name: 'Tutor Table', href: '/tutors', icon: '📋' };
const SESSION_TABLE: NavLink = { name: 'Session Table', href: '/sessions', icon: '🗂️' };

const ADMIN_LINKS: NavLink[] = [
  { name: 'Admin Home', href: '/admin', icon: '⭐' },
  { name: 'User Roles', href: '/admin/users', icon: '👥' },
  { name: 'Tutor Requests', href: '/admin/requests', icon: '📩' },
  { name: 'Attendance', href: '/admin/attendance', icon: '📊' },
  SESSION_TABLE,
  TUTOR_TABLE,
  LEADERBOARD,
];

export const NAV_LINKS: Record<Role, NavLink[]> = {
  developer: ADMIN_LINKS,
  admin: ADMIN_LINKS,
  teacher: [{ name: 'Teacher Home', href: '/teacher', icon: '🍎' }, TUTOR_TABLE, SESSION_TABLE, LEADERBOARD],
  lead: [{ name: 'Lead Home', href: '/lead', icon: '🏆' }, TUTOR_HOME, STUDENT_HOME, LEADERBOARD],
  tutor: [TUTOR_HOME, STUDENT_HOME],
  student: [STUDENT_HOME],
};

// Each role's icon in the View As menu: the icon of its home page.
export const ROLE_ICONS = Object.fromEntries(
  Object.entries(NAV_LINKS).map(([role, links]) => [role, links[0].icon]),
) as Record<Role, string>;
