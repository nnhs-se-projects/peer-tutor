'use server';

import { ObjectId } from 'mongodb';
import { after } from 'next/server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getTutoringRequestsCollection, getTutorsCollection, toObjectId } from '@/app/lib/db';
import { FormState, formValues } from '@/app/lib/definitions';
import { classInDepartment, isDepartment, LUNCH_PERIODS, LunchPeriod } from '@/app/lib/courses';
import { parseDateOnly, todayInSchoolZone } from '@/app/lib/dates';
import { sendRequestClaimed } from '@/app/lib/email';
import { requireRole } from '@/app/lib/session';

const text = (max: number) => z.string().trim().max(max, `Please keep this under ${max} characters.`);
const required = (max: number, message: string) => text(max).min(1, message);

const RequestSchema = z
  .object({
    studentFirstName: required(100, 'Please enter your first name.'),
    studentLastName: required(100, 'Please enter your last name.'),
    studentNumber: text(20),
    studentGrade: z.enum(['', '9', '10', '11', '12'], { message: 'Please choose a grade.' }),
    subject: z.string().refine(isDepartment, { message: 'Please choose a subject.' }),
    className: z.string().min(1, 'Please choose a class.'),
    topic: required(200, 'Please enter the topic or assignment.'),
    preferredDate: z
      .string()
      .refine((value) => parseDateOnly(value) !== null, { message: 'Please choose a date.' })
      .refine((value) => value >= todayInSchoolZone(), { message: 'The preferred date cannot be in the past.' }),
    preferredPeriod: z.coerce
      .number()
      .refine((value) => (LUNCH_PERIODS as readonly number[]).includes(value), { message: 'Please choose a lunch period.' }),
    notes: text(1000),
  })
  .superRefine((data, ctx) => {
    if (data.className && !classInDepartment(data.subject, data.className)) {
      ctx.addIssue({ code: 'custom', path: ['className'], message: 'Please choose a class from that subject.' });
    }
  });

// A student asks for tutoring. The request goes on the board of every tutor who lists the
// class. The email comes from the signed-in account, never from the form.
export async function createRequest(prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole('student');

  const validated = RequestSchema.safeParse({
    studentFirstName: formData.get('studentFirstName') ?? '',
    studentLastName: formData.get('studentLastName') ?? '',
    studentNumber: formData.get('studentNumber') ?? '',
    studentGrade: formData.get('studentGrade') ?? '',
    subject: formData.get('subject') ?? '',
    className: formData.get('className') ?? '',
    topic: formData.get('topic') ?? '',
    preferredDate: formData.get('preferredDate') ?? '',
    preferredPeriod: formData.get('preferredPeriod') ?? '',
    notes: formData.get('notes') ?? '',
  });
  if (!validated.success) {
    return {
      errors: validated.error.flatten().fieldErrors,
      message: 'Some answers need fixing. The request was not sent.',
      values: formValues(formData),
    };
  }
  const data = validated.data;

  try {
    const now = new Date();
    const collection = await getTutoringRequestsCollection();
    await collection.insertOne({
      _id: new ObjectId(),
      studentEmail: user.email,
      studentFirstName: data.studentFirstName,
      studentLastName: data.studentLastName,
      studentNumber: data.studentNumber,
      studentGrade: data.studentGrade,
      subject: data.subject,
      className: data.className,
      topic: data.topic,
      preferredDate: parseDateOnly(data.preferredDate)!,
      preferredPeriod: data.preferredPeriod as LunchPeriod,
      notes: data.notes,
      status: 'pending',
      tutorId: null,
      tutorName: null,
      tutorEmail: null,
      responseMessage: '',
      respondedAt: null,
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to send the request.', values: formValues(formData) };
  }

  revalidatePath('/tutor');
  return { ok: true, message: 'Your tutoring request has been submitted. A tutor will email you when they take it.' };
}

const ClaimSchema = z.object({
  requestId: z.string().refine((id) => toObjectId(id) !== null, { message: 'Request not found.' }),
  responseMessage: text(500),
});

// A tutor takes a request from the board. One conditional update means two tutors can't
// both get it: the second finds nothing to update. The student is emailed after the
// response is sent, so the tutor doesn't wait on Gmail. Then the tutor page shows the
// request under My Requests, with a note that it worked.
export async function claimRequest(requestId: string, prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole('tutor');

  const validated = ClaimSchema.safeParse({ requestId, responseMessage: formData.get('responseMessage') ?? '' });
  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors, message: 'The request could not be claimed.' };
  }
  const id = toObjectId(validated.data.requestId)!;

  try {
    const tutor = await (await getTutorsCollection()).findOne({ email: user.email, isActive: true });
    if (!tutor) {
      return { message: 'You need an active tutor record to claim requests. Fill out the expertise form first.' };
    }

    const collection = await getTutoringRequestsCollection();
    const now = new Date();
    const claimed = await collection.findOneAndUpdate(
      { _id: id, status: 'pending', className: { $in: tutor.classes } },
      {
        $set: {
          status: 'accepted',
          tutorId: tutor._id,
          tutorName: `${tutor.firstName} ${tutor.lastName}`,
          tutorEmail: tutor.email,
          responseMessage: validated.data.responseMessage || 'Accepted from the general request board.',
          respondedAt: now,
          updatedAt: now,
        },
      },
      { returnDocument: 'after' },
    );

    if (!claimed) {
      const existing = await collection.findOne({ _id: id });
      if (!existing) return { message: 'Request not found.' };
      if (existing.status !== 'pending') return { message: 'This request is no longer available.' };
      return { message: 'You can only claim requests for classes in your expertise list.' };
    }

    after(async () => {
      try {
        await sendRequestClaimed(claimed);
      } catch (error) {
        console.error('Failed to send the request-claimed email:', error);
      }
    });
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to claim the request.' };
  }

  revalidatePath('/tutor');
  revalidatePath('/tutor/sessions/new');
  redirect('/tutor?claimed=1');
}
