import { Metadata } from 'next';
import { requireRole } from '@/app/lib/session';
import { hasRole } from '@/app/lib/roles';
import { fetchTutorTable } from '@/app/lib/data/tutors';
import DataTable, { Column, DataRow } from '@/app/ui/data-table/data-table';
import { AddTutor, DeleteTutor, EditTutor } from '@/app/ui/tutors/buttons';
import { cardClass } from '@/app/ui/form-styles';

export const metadata: Metadata = {
  title: 'Tutor Table',
};

// Every tutor with their totals. Teachers see it; admins also add, edit and delete.
export default async function Page() {
  const user = await requireRole('teacher');
  const isAdmin = hasRole(user.role, 'admin');
  const tutors = await fetchTutorTable();

  // The legacy table: sort by name, grade, lunch, sessions and absences; search any column.
  const columns: Column[] = [
    { key: 'name', header: 'Tutor Name', sortable: true, searchable: true },
    { key: 'grade', header: 'Tutor Grade', sortable: true, searchable: true, numeric: true },
    { key: 'studentId', header: 'Tutor ID', searchable: true },
    { key: 'email', header: 'Email', searchable: true },
    { key: 'classes', header: 'Classes', searchable: true },
    { key: 'days', header: 'Days', searchable: true },
    { key: 'lunch', header: 'Lunch', sortable: true, searchable: true, numeric: true },
    { key: 'totalSessions', header: 'Total Sessions', sortable: true, searchable: true, numeric: true },
    { key: 'absences', header: 'Absences', sortable: true, searchable: true, numeric: true },
    ...(isAdmin ? [{ key: 'actions', header: 'Actions', export: false }] : []),
  ];
  const rows: DataRow[] = tutors.map((tutor) => {
    const name = `${tutor.firstName} ${tutor.lastName}`;
    return {
      id: tutor._id,
      values: {
        name,
        grade: tutor.grade,
        studentId: tutor.studentId,
        email: tutor.email,
        classes: tutor.classes.join(', '),
        days: tutor.daysAvailable.join(', '),
        lunch: tutor.lunchPeriod,
        totalSessions: tutor.totalSessions,
        absences: tutor.daysMissed,
      },
      display: {
        ...(tutor.isActive ? {} : { name: <span>{name} <span className="rounded bg-gray-200 px-1.5 text-xs text-gray-600">inactive</span></span> }),
        ...(isAdmin
          ? {
              actions: (
                <div className="flex gap-2">
                  <EditTutor id={tutor._id} />
                  <DeleteTutor id={tutor._id} name={name} />
                </div>
              ),
            }
          : {}),
      },
    };
  });

  return (
    <main className="mx-auto w-full max-w-[1600px] px-4 py-8">
      <h1 className="mb-8 text-center text-4xl font-bold text-white">Tutor Database</h1>
      <div className={cardClass}>
        {isAdmin && (
          <div className="mb-4">
            <AddTutor />
          </div>
        )}
        <DataTable columns={columns} rows={rows} exportName="tutors-export" sheetName="Tutors" emptyMessage="No tutors yet." />
      </div>
    </main>
  );
}
