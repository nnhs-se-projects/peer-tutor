'use server';

import { MongoServerError, ObjectId } from 'mongodb';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getTutorsCollection } from '@/app/lib/db';
import { FormState, formValues } from '@/app/lib/definitions';
import { ALL_CLASSES, Grade, GRADES, LunchPeriod, LUNCH_PERIODS, Weekday, WEEKDAYS } from '@/app/lib/courses';
import { requireRole } from '@/app/lib/session';

const LISTS = ['daysAvailable', 'classes'];
const ID_TAKEN = 'That ID number already belongs to another tutor. Please ask an admin for help.';

const ExpertiseSchema = z.object({
  firstName: z.string().trim().min(1, 'Please enter your first name.').max(100),
  lastName: z.string().trim().min(1, 'Please enter your last name.').max(100),
  grade: z.coerce.number().refine((g) => (GRADES as readonly number[]).includes(g), { message: 'Please choose your grade.' }),
  returning: z.enum(['new', 'returning'], { message: 'Please choose new or returning.' }),
  lunchPeriod: z.coerce
    .number()
    .refine((p) => (LUNCH_PERIODS as readonly number[]).includes(p), { message: 'Please choose your lunch period.' }),
  daysAvailable: z.array(z.enum(WEEKDAYS)),
  classes: z.array(z.string().refine((c) => ALL_CLASSES.includes(c), { message: 'Please choose classes from the list.' })),
});

// Only the first save sets the student ID (as legacy: it's read-only after that).
const StudentIdSchema = z.coerce
  .number({ message: 'Please enter your ID number.' })
  .int('Please enter your ID number.')
  .positive('Please enter your ID number.');

// A tutor saves their own expertise: the first save creates their tutor record, later saves
// update it. It never changes the email, the student ID, Active or the session count; those
// are an admin's (the tutor form under /tutors).
export async function saveMyExpertise(prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole('tutor');

  const validated = ExpertiseSchema.safeParse({
    firstName: formData.get('firstName') ?? '',
    lastName: formData.get('lastName') ?? '',
    grade: formData.get('grade') ?? '',
    returning: formData.get('returning') ?? '',
    lunchPeriod: formData.get('lunchPeriod') ?? '',
    daysAvailable: formData.getAll('daysAvailable'),
    classes: formData.getAll('classes'),
  });
  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors, message: 'Some answers need fixing. Nothing was saved.', values: formValues(formData, LISTS) };
  }
  const details = {
    firstName: validated.data.firstName,
    lastName: validated.data.lastName,
    grade: validated.data.grade as Grade,
    returning: validated.data.returning === 'returning',
    lunchPeriod: validated.data.lunchPeriod as LunchPeriod,
    daysAvailable: WEEKDAYS.filter((day) => validated.data.daysAvailable.includes(day)) as Weekday[],
    classes: [...new Set(validated.data.classes)],
  };

  try {
    const collection = await getTutorsCollection();
    const now = new Date();
    const existing = await collection.findOne({ email: user.email });
    if (existing) {
      await collection.updateOne({ _id: existing._id }, { $set: { ...details, updatedAt: now } });
    } else {
      const studentId = StudentIdSchema.safeParse(formData.get('studentId') ?? '');
      if (!studentId.success) {
        return { errors: { studentId: studentId.error.flatten().formErrors }, message: 'Some answers need fixing. Nothing was saved.', values: formValues(formData, LISTS) };
      }
      if (await collection.findOne({ studentId: studentId.data })) {
        return { errors: { studentId: [ID_TAKEN] }, message: 'Nothing was saved.', values: formValues(formData, LISTS) };
      }
      await collection.insertOne({
        _id: new ObjectId(),
        email: user.email,
        studentId: studentId.data,
        ...details,
        isActive: true,
        pastSessionCount: 0,
        createdAt: now,
        updatedAt: now,
      });
    }
  } catch (error) {
    // The unique index catches two saves racing for the same ID.
    if (error instanceof MongoServerError && error.code === 11000) {
      return { errors: { studentId: [ID_TAKEN] }, message: 'Nothing was saved.', values: formValues(formData, LISTS) };
    }
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to save your expertise.', values: formValues(formData, LISTS) };
  }

  revalidatePath('/tutor/expertise');
  revalidatePath('/tutor');
  revalidatePath('/student');
  return { ok: true, message: 'Your expertise was saved.' };
}
