'use server';

import { ObjectId } from 'mongodb';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import {
  getTutoringRequestsCollection,
  getTutoringSessionsCollection,
  getTutorsCollection,
  toObjectId,
  withTransaction,
} from '@/app/lib/db';
import { FormState } from '@/app/lib/definitions';
import { classInDepartment, COURSES, isDepartment, SESSION_FOCUS_VALUES, SESSION_PERIODS } from '@/app/lib/courses';
import { parseDateOnly } from '@/app/lib/dates';
import { lastFirst } from '@/app/lib/utils';
import { requireRole } from '@/app/lib/session';

const SessionSchema = z
  .object({
    requestId: z.string().refine((id) => id === '' || toObjectId(id) !== null, { message: 'Please choose a request from the list.' }),
    date: z.string().refine((value) => parseDateOnly(value) !== null, { message: 'Please choose the date of the session.' }),
    period: z.enum(SESSION_PERIODS, { message: 'Please choose a period.' }),
    department: z.string().refine(isDepartment, { message: 'Please choose a department.' }),
    className: z.string().min(1, 'Please choose a class.'),
    teacher: z.string().min(1, 'Please choose a teacher.'),
    focus: z.string().refine((value) => (SESSION_FOCUS_VALUES as string[]).includes(value), { message: 'Please choose a focus.' }),
    workAccomplished: z.string().trim().min(1, 'Please describe the work accomplished.').max(1000, 'Please keep this under 1000 characters.'),
    tuteeName: z.string().trim().min(1, "Please enter the student's name as Last, First.").max(100, 'Please keep this under 100 characters.'),
    isMakeup: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.className && !classInDepartment(data.department, data.className)) {
      ctx.addIssue({ code: 'custom', path: ['className'], message: 'Please choose a class from that department.' });
    }
    if (isDepartment(data.department) && data.teacher && !(COURSES[data.department].teachers as readonly string[]).includes(data.teacher)) {
      ctx.addIssue({ code: 'custom', path: ['teacher'], message: 'Please choose a teacher from that department.' });
    }
  });

class NotYourRequest extends Error {}

// A tutor logs a session, for themselves. If it came from a request they claimed, the
// request becomes completed in the same transaction, so the two can't disagree.
export async function logSession(prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole('tutor');

  const validated = SessionSchema.safeParse({
    requestId: formData.get('requestId') ?? '',
    date: formData.get('date') ?? '',
    period: formData.get('period') ?? '',
    department: formData.get('department') ?? '',
    className: formData.get('className') ?? '',
    teacher: formData.get('teacher') ?? '',
    focus: formData.get('focus') ?? '',
    workAccomplished: formData.get('workAccomplished') ?? '',
    tuteeName: formData.get('tuteeName') ?? '',
    isMakeup: formData.get('isMakeup') === 'on',
  });
  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors, message: 'Some answers need fixing. The session was not logged.' };
  }
  const data = validated.data;
  const requestId = data.requestId ? toObjectId(data.requestId) : null;

  try {
    const tutor = await (await getTutorsCollection()).findOne({ email: user.email });
    if (!tutor) {
      return { message: "There is no tutor record for your account, so sessions can't be logged yet. Fill out the expertise form first." };
    }
    const [sessions, requests] = await Promise.all([getTutoringSessionsCollection(), getTutoringRequestsCollection()]);
    await withTransaction(async (session) => {
      if (requestId) {
        // Only this tutor's own request, and only while it's claimed.
        const result = await requests.updateOne(
          { _id: requestId, tutorId: tutor._id, status: 'accepted' },
          { $set: { status: 'completed', updatedAt: new Date() } },
          { session },
        );
        if (result.matchedCount === 0) throw new NotYourRequest();
      }
      await sessions.insertOne(
        {
          _id: new ObjectId(),
          tutorId: tutor._id,
          tutorName: lastFirst(tutor.firstName, tutor.lastName),
          tuteeName: data.tuteeName,
          date: parseDateOnly(data.date)!,
          period: data.period,
          teacher: data.teacher,
          department: data.department,
          className: data.className,
          focus: data.focus,
          workAccomplished: data.workAccomplished,
          isMakeup: data.isMakeup,
          requestId,
          createdAt: new Date(),
        },
        { session },
      );
    });
  } catch (error) {
    if (error instanceof NotYourRequest) {
      return { errors: { requestId: ['That request is not one of your claimed requests.'] }, message: 'The session was not logged.' };
    }
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to log the session.' };
  }

  revalidatePath('/leaderboard');
  revalidatePath('/tutor');
  revalidatePath('/tutor/attendance');
  redirect('/leaderboard');
}
