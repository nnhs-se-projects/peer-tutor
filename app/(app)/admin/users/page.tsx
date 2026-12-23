import { Metadata } from 'next';
import { requireRole } from '@/app/lib/session';
import { fetchUsersWithTutorStatus } from '@/app/lib/data/users';
import { ROLE_LABELS } from '@/app/lib/roles';
import DataTable, { Column, DataRow } from '@/app/ui/data-table/data-table';
import RoleSelect from '@/app/ui/users/role-select';
import AddUserForm from '@/app/ui/users/add-user-form';
import { cardClass } from '@/app/ui/form-styles';

export const metadata: Metadata = {
  title: 'User Role Management',
};

const COLUMNS: Column[] = [
  { key: 'name', header: 'Name', sortable: true, searchable: true },
  { key: 'email', header: 'Email', sortable: true, searchable: true },
  { key: 'role', header: 'Role', sortable: true, searchable: true },
  { key: 'tutorStatus', header: 'Tutor Status', sortable: true, searchable: true },
  { key: 'lastSignIn', header: 'Last Sign-in', sortable: true, searchable: true },
];

// Everyone who has signed in or been given a role, with a role select each.
export default async function Page() {
  const user = await requireRole('admin');
  const canManageDevelopers = user.realRole === 'developer' && user.role === 'developer';
  const users = await fetchUsersWithTutorStatus();

  const rows: DataRow[] = users.map((person) => ({
    id: person._id,
    values: {
      name: person.name,
      email: person.email,
      role: ROLE_LABELS[person.role],
      tutorStatus: person.tutorStatus ?? '—',
      lastSignIn: person.lastSignInAt
        ? new Date(person.lastSignInAt).toLocaleDateString('en-US', { timeZone: 'America/Chicago' })
        : 'Never',
    },
    sortValues: { lastSignIn: person.lastSignInAt ?? '' },
    display: {
      role: <RoleSelect userId={person._id} role={person.role} canManageDevelopers={canManageDevelopers} isSelf={person.email === user.email} />,
    },
  }));

  return (
    <main className="mx-auto w-full max-w-[1400px] space-y-6 px-4 py-8">
      <h1 className="text-center text-4xl font-bold text-white">User Role Management</h1>
      <section className={cardClass}>
        <h2 className="mb-1 text-xl font-bold text-gray-800">Add a person</h2>
        <p className="mb-4 text-sm text-gray-600">For someone who hasn&apos;t signed in yet, such as a new teacher.</p>
        <AddUserForm canManageDevelopers={canManageDevelopers} />
      </section>
      <section className={cardClass}>
        <DataTable columns={COLUMNS} rows={rows} exportName="users-export" sheetName="Users" emptyMessage="No users yet." />
      </section>
    </main>
  );
}
