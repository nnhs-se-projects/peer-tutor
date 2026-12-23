'use server';

import { MongoServerError, ObjectId } from 'mongodb';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { AttendanceEntry, getAttendanceCollection, getSettingsCollection, getTutorsCollection, toObjectId } from '@/app/lib/db';
import { FormState } from '@/app/lib/definitions';
import { ATTENDANCE_STATUSES } from '@/app/lib/attendance';
import { LUNCH_PERIODS, LunchPeriod } from '@/app/lib/courses';
import { formatDateOnly, parseDateOnly, todayInSchoolZone } from '@/app/lib/dates';
import { requireRole } from '@/app/lib/session';

const objectId = z.string().refine((id) => toObjectId(id) !== null, { message: 'Not a valid id.' });
const dateOnly = z.string().refine((value) => parseDateOnly(value) !== null, { message: 'Please choose a date.' });

// Every page that shows days missed or attendance.
function revalidateAttendance() {
  for (const path of ['/lead/attendance', '/lead/notifications', '/admin/attendance', '/tutor/attendance', '/tutors']) {
    revalidatePath(path);
  }
}

const SaveSchema = z.object({
  lunchPeriod: z.number().refine((p) => (LUNCH_PERIODS as readonly number[]).includes(p), { message: 'Please choose a lunch period.' }),
  entries: z
    .array(
      z.object({
        tutorId: objectId,
        status: z.enum(ATTENDANCE_STATUSES),
        futureMakeup: z.boolean().optional(),
        futureAbsenceDate: dateOnly.optional(),
      }),
    )
    .min(1, 'Mark at least one tutor.'),
});

export type SaveAttendanceInput = z.infer<typeof SaveSchema>;

// A lead saves today's attendance for one lunch period. It replaces that day's record in
// one atomic upsert, as legacy did, so saving twice leaves one record with the new marks.
// The date is always today on the server's (Chicago) calendar, and names and emails come
// from the tutor records, never from the browser. Called directly by the attendance form.
export async function saveAttendance(input: SaveAttendanceInput): Promise<{ message: string }> {
  await requireRole('lead');

  const validated = SaveSchema.safeParse(input);
  if (!validated.success) return { message: 'The attendance could not be saved: some marks were not valid.' };
  const { lunchPeriod, entries } = validated.data;
  const ids = entries.map((entry) => toObjectId(entry.tutorId)!);
  if (new Set(entries.map((entry) => entry.tutorId)).size !== entries.length) {
    return { message: 'A tutor was marked twice. Please reload the page and try again.' };
  }

  try {
    const tutors = await (await getTutorsCollection()).find({ _id: { $in: ids }, isActive: true }).toArray();
    const tutorsById = new Map(tutors.map((tutor) => [tutor._id.toString(), tutor]));
    if (tutors.length !== ids.length) {
      return { message: 'The tutor list has changed. Please reload the page and try again.' };
    }

    const docEntries: AttendanceEntry[] = entries.map((entry) => {
      const tutor = tutorsById.get(entry.tutorId)!;
      const futureMakeup = entry.status === 'makeup' && entry.futureMakeup === true;
      return {
        _id: new ObjectId(),
        tutorId: tutor._id,
        studentId: tutor.studentId,
        firstName: tutor.firstName,
        lastName: tutor.lastName,
        email: tutor.email,
        status: entry.status,
        futureMakeup,
        futureAbsenceDate: futureMakeup && entry.futureAbsenceDate ? parseDateOnly(entry.futureAbsenceDate) : null,
      };
    });

    const collection = await getAttendanceCollection();
    const filter = { date: parseDateOnly(todayInSchoolZone())!, lunchPeriod: lunchPeriod as LunchPeriod };
    const now = new Date();
    const update = { $set: { entries: docEntries, updatedAt: now }, $setOnInsert: { createdAt: now } };
    try {
      await collection.updateOne(filter, update, { upsert: true });
    } catch (error) {
      // Two leads saving the same lunch at once: the unique index lets only one insert, so
      // the other updates the record that now exists, as legacy did.
      if (!(error instanceof MongoServerError && error.code === 11000)) throw error;
      await collection.updateOne(filter, update);
    }
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to save the attendance.' };
  }

  revalidateAttendance();
  redirect(`/lead?saved=${lunchPeriod}`);
}

const ChangesSchema = z
  .array(z.object({ entryId: objectId, status: z.enum(ATTENDANCE_STATUSES) }))
  .min(1, 'There are no changes to save.');

// An admin fixes statuses in a saved record, each entry by its _id.
export async function updateAttendanceStatuses(
  attendanceId: string,
  changes: { entryId: string; status: string }[],
): Promise<FormState> {
  await requireRole('admin');
  const id = toObjectId(attendanceId);
  const validated = ChangesSchema.safeParse(changes);
  if (!id || !validated.success) return { message: 'Those changes could not be saved.' };

  try {
    const collection = await getAttendanceCollection();
    let updated = 0;
    for (const change of validated.data) {
      const result = await collection.updateOne(
        { _id: id, 'entries._id': toObjectId(change.entryId)! },
        { $set: { 'entries.$.status': change.status, updatedAt: new Date() } },
      );
      updated += result.matchedCount;
    }
    if (updated === 0) return { message: 'That attendance record was not found. Please search again.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to save the changes.' };
  }

  revalidateAttendance();
  return { ok: true, message: 'Changes saved successfully!' };
}

// An admin starts a new semester: days missed count from this date. The older records
// stay (they're still on this page), they just stop counting. Replaces purge-attendance.js.
export async function startNewSemester(prevState: FormState, formData: FormData): Promise<FormState> {
  await requireRole('admin');
  const validated = z.object({ semesterStart: dateOnly }).safeParse({ semesterStart: formData.get('semesterStart') ?? '' });
  if (!validated.success) return { errors: validated.error.flatten().fieldErrors, message: 'The semester was not started.' };

  try {
    const collection = await getSettingsCollection();
    await collection.updateOne(
      { _id: 'attendance' },
      { $set: { semesterStart: parseDateOnly(validated.data.semesterStart)! } },
      { upsert: true },
    );
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to start the new semester.' };
  }

  revalidateAttendance();
  return { ok: true, message: `Days missed now count from ${formatDateOnly(validated.data.semesterStart, { dateStyle: 'long' })}.` };
}
