'use server';

import { MongoServerError, ObjectId } from 'mongodb';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getTutorsCollection, getUsersCollection, toObjectId, TutorDocument } from '@/app/lib/db';
import { FormState, formValues } from '@/app/lib/definitions';
import { ALL_CLASSES, Grade, GRADES, LunchPeriod, LUNCH_PERIODS, Weekday, WEEKDAYS } from '@/app/lib/courses';
import { defaultRoleForEmail, isAllowedEmail } from '@/app/lib/roles';
import { requireRole } from '@/app/lib/session';

const LISTS = ['daysAvailable', 'classes'];
const ID_TAKEN = 'That ID number already belongs to another tutor. Please ask an admin for help.';
const FIX = 'Some answers need fixing. Nothing was saved.';

const ExpertiseSchema = z.object({
  firstName: z.string().trim().min(1, 'Please enter the first name.').max(100),
  lastName: z.string().trim().min(1, 'Please enter the last name.').max(100),
  grade: z.coerce.number().refine((g) => (GRADES as readonly number[]).includes(g), { message: 'Please choose a grade.' }),
  returning: z.enum(['new', 'returning'], { message: 'Please choose new or returning.' }),
  lunchPeriod: z.coerce
    .number()
    .refine((p) => (LUNCH_PERIODS as readonly number[]).includes(p), { message: 'Please choose a lunch period.' }),
  daysAvailable: z.array(z.enum(WEEKDAYS)),
  classes: z.array(z.string().refine((c) => ALL_CLASSES.includes(c), { message: 'Please choose classes from the list.' })),
});

const StudentIdSchema = z.coerce
  .number({ message: 'Please enter the ID number.' })
  .int('Please enter the ID number.')
  .positive('Please enter the ID number.');

// The fields only an admin sets (the tutor form under /tutors).
// The email must be a district address when it's set or changed; an unchanged one is kept
// as it is (the placeholder tutors have @example.com addresses).
const DISTRICT_EMAIL = 'Please enter a District 203 email address.';
const AdminSchema = z.object({
  email: z.string().trim().toLowerCase().email(DISTRICT_EMAIL),
  studentId: StudentIdSchema,
  isActive: z.boolean(),
  pastSessionCount: z.coerce.number({ message: 'Please enter a number.' }).int('Please enter a whole number.').min(0, 'This cannot be negative.'),
});

function parseExpertise(formData: FormData) {
  return ExpertiseSchema.safeParse({
    firstName: formData.get('firstName') ?? '',
    lastName: formData.get('lastName') ?? '',
    grade: formData.get('grade') ?? '',
    returning: formData.get('returning') ?? '',
    lunchPeriod: formData.get('lunchPeriod') ?? '',
    daysAvailable: formData.getAll('daysAvailable'),
    classes: formData.getAll('classes'),
  });
}

function toDetails(data: z.infer<typeof ExpertiseSchema>) {
  return {
    firstName: data.firstName,
    lastName: data.lastName,
    grade: data.grade as Grade,
    returning: data.returning === 'returning',
    lunchPeriod: data.lunchPeriod as LunchPeriod,
    daysAvailable: WEEKDAYS.filter((day) => data.daysAvailable.includes(day)) as Weekday[],
    classes: [...new Set(data.classes)],
  };
}

function revalidateTutors() {
  for (const path of ['/tutors', '/leaderboard', '/student', '/lead/attendance', '/admin/users']) revalidatePath(path);
}

// A tutor is active: they're at least a tutor. (Lead, teacher, admin and developer are
// never lowered.) Creates the user if they haven't signed in yet.
async function makeTutor(email: string, name: string) {
  const users = await getUsersCollection();
  const user = await users.findOne({ email });
  if (!user) {
    await users.insertOne({ _id: new ObjectId(), email, name, role: 'tutor', googleId: null, createdAt: new Date(), lastSignInAt: null });
  } else if (user.role === 'student') {
    await users.updateOne({ _id: user._id }, { $set: { role: 'tutor' } });
  }
}

// A tutor stops tutoring (inactive or deleted): a tutor or lead goes back to their
// domain's default role. Legacy did the same by ignoring inactive tutor records at sign-in.
async function endTutoring(email: string) {
  const users = await getUsersCollection();
  await users.updateOne({ email, role: { $in: ['tutor', 'lead'] } }, { $set: { role: defaultRoleForEmail(email) } });
}

// If another tutor already has this email or ID, a message and a link to them.
async function conflictWith(email: string, studentId: number, exceptId?: ObjectId): Promise<FormState | null> {
  const collection = await getTutorsCollection();
  const other: TutorDocument | null = await collection.findOne({
    $or: [{ email }, { studentId }],
    ...(exceptId ? { _id: { $ne: exceptId } } : {}),
  });
  if (!other) return null;
  const what = other.email === email ? 'That email' : 'That ID number';
  return {
    errors: other.email === email ? { email: [`${what} already belongs to another tutor.`] } : { studentId: [`${what} already belongs to another tutor.`] },
    message: `${what} already belongs to ${other.firstName} ${other.lastName}. Nothing was saved.`,
    link: { href: `/tutors/${other._id}/edit`, label: `Edit ${other.firstName} ${other.lastName}` },
  };
}

// A tutor saves their own expertise: the first save creates their tutor record, later saves
// update it. It never changes the email, the student ID, Active or the session count; those
// are an admin's (the tutor form under /tutors).
export async function saveMyExpertise(prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole('tutor');

  const validated = parseExpertise(formData);
  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors, message: FIX, values: formValues(formData, LISTS) };
  }
  const details = toDetails(validated.data);

  try {
    const collection = await getTutorsCollection();
    const now = new Date();
    const existing = await collection.findOne({ email: user.email });
    if (existing) {
      await collection.updateOne({ _id: existing._id }, { $set: { ...details, updatedAt: now } });
    } else {
      // Only the first save sets the student ID (as legacy: it's read-only after that).
      const studentId = StudentIdSchema.safeParse(formData.get('studentId') ?? '');
      if (!studentId.success) {
        return { errors: { studentId: studentId.error.flatten().formErrors }, message: FIX, values: formValues(formData, LISTS) };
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

function parseAdmin(formData: FormData) {
  const expertise = parseExpertise(formData);
  const admin = AdminSchema.safeParse({
    email: formData.get('email') ?? '',
    studentId: formData.get('studentId') ?? '',
    isActive: formData.get('isActive') === 'on',
    pastSessionCount: formData.get('pastSessionCount') || '0',
  });
  if (!expertise.success || !admin.success) {
    return {
      error: {
        errors: { ...(expertise.success ? {} : expertise.error.flatten().fieldErrors), ...(admin.success ? {} : admin.error.flatten().fieldErrors) },
        message: FIX,
        values: formValues(formData, LISTS),
      } satisfies FormState,
    };
  }
  return { data: { ...toDetails(expertise.data), ...admin.data } };
}

// An admin adds a tutor. Unlike legacy, a taken email or ID is refused (with a link to that
// tutor) instead of quietly updating them. The person becomes at least a tutor.
export async function createTutor(prevState: FormState, formData: FormData): Promise<FormState> {
  await requireRole('admin');
  const parsed = parseAdmin(formData);
  if (parsed.error) return parsed.error;
  const data = parsed.data;
  if (!isAllowedEmail(data.email)) return { errors: { email: [DISTRICT_EMAIL] }, message: FIX, values: formValues(formData, LISTS) };

  try {
    const conflict = await conflictWith(data.email, data.studentId);
    if (conflict) return { ...conflict, values: formValues(formData, LISTS) };
    const now = new Date();
    await (await getTutorsCollection()).insertOne({ _id: new ObjectId(), ...data, createdAt: now, updatedAt: now });
    if (data.isActive) await makeTutor(data.email, `${data.firstName} ${data.lastName}`);
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      return { message: 'That email or ID number already belongs to another tutor. Nothing was saved.', values: formValues(formData, LISTS) };
    }
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to add the tutor.', values: formValues(formData, LISTS) };
  }

  revalidateTutors();
  redirect('/tutors');
}

// An admin edits any tutor, including Active and the sessions from before the site.
// Unchecking Active makes a tutor or lead their domain's default role again; checking it
// makes a student a tutor.
export async function updateTutor(tutorId: string, prevState: FormState, formData: FormData): Promise<FormState> {
  await requireRole('admin');
  const id = toObjectId(tutorId);
  if (!id) return { message: 'Tutor not found.' };
  const parsed = parseAdmin(formData);
  if (parsed.error) return parsed.error;
  const data = parsed.data;

  try {
    const collection = await getTutorsCollection();
    const existing = await collection.findOne({ _id: id });
    if (!existing) return { message: 'That tutor no longer exists.' };
    if (data.email !== existing.email && !isAllowedEmail(data.email)) {
      return { errors: { email: [DISTRICT_EMAIL] }, message: FIX, values: formValues(formData, LISTS) };
    }
    const conflict = await conflictWith(data.email, data.studentId, id);
    if (conflict) return { ...conflict, values: formValues(formData, LISTS) };
    await collection.updateOne({ _id: id }, { $set: { ...data, updatedAt: new Date() } });
    if (data.isActive) await makeTutor(data.email, `${data.firstName} ${data.lastName}`);
    else await endTutoring(data.email);
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      return { message: 'That email or ID number already belongs to another tutor. Nothing was saved.', values: formValues(formData, LISTS) };
    }
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to save the tutor.', values: formValues(formData, LISTS) };
  }

  revalidateTutors();
  redirect('/tutors');
}

// An admin deletes a tutor. Their sessions stay, under the name they were logged with;
// their attendance entries stay too. A tutor or lead goes back to their default role.
export async function deleteTutor(tutorId: string): Promise<FormState> {
  await requireRole('admin');
  const id = toObjectId(tutorId);
  if (!id) return { message: 'Tutor not found.' };
  try {
    const deleted = await (await getTutorsCollection()).findOneAndDelete({ _id: id });
    if (deleted) await endTutoring(deleted.email);
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to delete the tutor.' };
  }
  revalidateTutors();
  return { ok: true, message: 'The tutor was deleted.' };
}
