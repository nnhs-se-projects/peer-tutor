// Roles, what each role includes, and who gets which role by default.
// No server code here, so client components can import it too.

export const ROLES = ['student', 'tutor', 'lead', 'teacher', 'admin', 'developer'] as const;
export type Role = (typeof ROLES)[number];

// The roles each role includes (legacy ROLE_HIERARCHY). It isn't a straight line: a
// teacher is not a tutor, and a lead is not a teacher.
export const ROLE_INCLUDES: Record<Role, readonly Role[]> = {
  developer: ['developer', 'admin', 'teacher', 'lead', 'tutor', 'student'],
  admin: ['admin', 'teacher', 'lead', 'tutor', 'student'],
  teacher: ['teacher', 'student'],
  lead: ['lead', 'tutor', 'student'],
  tutor: ['tutor', 'student'],
  student: ['student'],
};

// True when `role` includes any of `required`, e.g. hasRole('lead', 'tutor') is true.
export function hasRole(role: Role, ...required: Role[]): boolean {
  return required.some((r) => ROLE_INCLUDES[role].includes(r));
}

// The roles a user can pick in View As: the ones below their own. Tutors and students
// don't get View As.
export function viewAsRolesFor(role: Role): Role[] {
  if (role === 'tutor' || role === 'student') return [];
  return ROLE_INCLUDES[role].filter((r) => r !== role);
}

// Where "/" sends each role (the first link in the legacy navbar for that role).
export const ROLE_HOME: Record<Role, string> = {
  developer: '/admin',
  admin: '/admin',
  teacher: '/teacher',
  lead: '/lead',
  tutor: '/tutor',
  student: '/student',
};

export const ROLE_LABELS: Record<Role, string> = {
  developer: 'Developer',
  admin: 'Admin',
  teacher: 'Teacher',
  lead: 'Lead',
  tutor: 'Tutor',
  student: 'Student',
};

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value);
}

// Only district Google accounts may sign in.
export const STAFF_DOMAIN = 'naperville203.org';
export const STUDENT_DOMAIN = 'stu.naperville203.org';
export const ALLOWED_EMAIL_DOMAINS = [STAFF_DOMAIN, STUDENT_DOMAIN];

export function emailDomain(email: string): string {
  return email.trim().toLowerCase().split('@')[1] ?? '';
}

export function isAllowedEmail(email: string): boolean {
  return ALLOWED_EMAIL_DOMAINS.includes(emailDomain(email));
}

// The role someone gets the first time they sign in: teacher for staff, student for
// everyone else.
export function defaultRoleForEmail(email: string): Role {
  return emailDomain(email) === STAFF_DOMAIN ? 'teacher' : 'student';
}
