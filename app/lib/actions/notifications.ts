'use server';

import { z } from 'zod';
import { getTutorsCollection, toObjectId, TutorDocument } from '@/app/lib/db';
import { SendResult } from '@/app/lib/definitions';
import { fetchDaysMissed, fetchTutorsWithDaysMissed } from '@/app/lib/data/attendance';
import { sendAbsenceNotice, sendTutorMessage as emailTutors } from '@/app/lib/email';
import { requireRole } from '@/app/lib/session';

// Email each tutor their days missed, one at a time, and report who was reached. These
// are sent while the action runs (not in after()), so the lead sees which ones failed.
async function notify(tutors: { name: string; email: string; daysMissed: number }[]): Promise<SendResult> {
  const sent: string[] = [];
  const failed: { name: string; reason: string }[] = [];
  for (const tutor of tutors) {
    try {
      await sendAbsenceNotice({ email: tutor.email, name: tutor.name, absenceCount: tutor.daysMissed });
      sent.push(tutor.name);
    } catch (error) {
      console.error(`Failed to send an absence notice to ${tutor.name}:`, error);
      failed.push({ name: tutor.name, reason: error instanceof Error ? error.message : String(error) });
    }
  }
  const message = `Sent ${sent.length} notification${sent.length === 1 ? '' : 's'}${failed.length ? `, ${failed.length} failed` : ''}.`;
  return { ok: failed.length === 0, message, sent, failed };
}

// The "Notify" button on one row (or any chosen tutors).
export async function sendAbsenceNotices(tutorIds: string[]): Promise<SendResult> {
  await requireRole('lead');
  const ids = tutorIds.map(toObjectId).filter((id) => id !== null);
  if (ids.length === 0) return { message: 'No tutors were chosen.' };
  try {
    const tutors: TutorDocument[] = await (await getTutorsCollection()).find({ _id: { $in: ids } }).toArray();
    const daysMissed = await fetchDaysMissed(tutors.map((tutor) => tutor._id.toString()));
    return await notify(
      tutors.map((tutor) => ({
        name: `${tutor.firstName} ${tutor.lastName}`,
        email: tutor.email,
        daysMissed: daysMissed[tutor._id.toString()] ?? 0,
      })),
    );
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to send the notices.' };
  }
}

// "Notify All Listed": every active tutor at or above the threshold in the form.
export async function sendAbsenceNoticesAbove(prevState: SendResult, formData: FormData): Promise<SendResult> {
  await requireRole('lead');
  const min = z.coerce.number().positive().catch(1).parse(formData.get('min'));
  try {
    const tutors = await fetchTutorsWithDaysMissed(min);
    if (tutors.length === 0) return { ok: true, message: 'No tutors found above the absence threshold.' };
    return await notify(tutors);
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to send the notices.' };
  }
}

const MessageSchema = z.object({
  to: z.array(z.string().trim().toLowerCase()).min(1, 'Choose at least one tutor.'),
  subject: z.string().trim().min(1, 'Please enter a subject.').max(200),
  message: z.string().trim().min(1, 'Please write a message.').max(10000),
});

// A lead's message to chosen tutors, sent once with every tutor as Bcc. Every recipient
// must be a tutor's email: the form can't be used to email anyone else.
export async function sendTutorMessage(prevState: SendResult, formData: FormData): Promise<SendResult> {
  await requireRole('lead');
  const validated = MessageSchema.safeParse({
    to: formData.getAll('to').map(String),
    subject: formData.get('subject') ?? '',
    message: formData.get('message') ?? '',
  });
  if (!validated.success) return { errors: validated.error.flatten().fieldErrors, message: 'The message was not sent.' };
  const recipients = [...new Set(validated.data.to)];

  try {
    const tutors = await (await getTutorsCollection()).find({ email: { $in: recipients } }, { projection: { email: 1 } }).toArray();
    const tutorEmails = new Set(tutors.map((tutor) => tutor.email));
    if (recipients.some((address) => !tutorEmails.has(address))) {
      return { errors: { to: ['Notifications can only be sent to tutors.'] }, message: 'The message was not sent.' };
    }
    await emailTutors({ bcc: recipients, subject: validated.data.subject, text: validated.data.message });
  } catch (error) {
    console.error('Failed to send the message:', error);
    return { message: `The message was not sent: ${error instanceof Error ? error.message : String(error)}` };
  }
  return { ok: true, message: `Sent to ${recipients.length} tutor${recipients.length === 1 ? '' : 's'}.` };
}
