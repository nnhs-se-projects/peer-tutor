// Email from the program's Gmail account. With EMAIL_MODE=log (the default outside
// production), messages are printed to the console instead of being sent, so a
// development database can never email a real student. The text is the legacy text.
import nodemailer from 'nodemailer';
import { formatDateOnly } from '@/app/lib/dates';

type Email = { to?: string; bcc?: string[]; subject: string; text: string };

export function emailMode(): 'log' | 'send' {
  const mode = process.env.EMAIL_MODE ?? (process.env.NODE_ENV === 'production' ? 'send' : 'log');
  return mode === 'send' ? 'send' : 'log';
}

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
    throw new Error('Email is not set up: EMAIL_USER and EMAIL_PASSWORD are needed when EMAIL_MODE=send.');
  }
  transporter ??= nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASSWORD },
  });
  return transporter;
}

// Send one email, or print it in log mode. Throws if Gmail refuses it.
export async function sendEmail({ to, bcc, subject, text }: Email) {
  if (emailMode() === 'log') {
    console.log(['--- email (EMAIL_MODE=log, not sent) ---', `To: ${to ?? '(the program account)'}`,
      ...(bcc?.length ? [`Bcc: ${bcc.join(', ')}`] : []), `Subject: ${subject}`, '', text, '---'].join('\n'));
    return;
  }
  const from = process.env.EMAIL_USER;
  await getTransporter().sendMail({ from, to: to ?? from, bcc, subject, text });
}

// Join the lines of a plain-text email, dropping the optional ones that were left out.
const lines = (...parts: (string | null)[]) => parts.filter((part) => part !== null).join('\n');

// To the student, when a tutor claims their request.
export async function sendRequestClaimed(request: {
  studentEmail: string;
  studentFirstName: string;
  tutorName: string | null;
  subject: string;
  className: string;
  preferredDate: Date;
  preferredPeriod: number;
  responseMessage: string;
}) {
  await sendEmail({
    to: request.studentEmail,
    subject: 'Your Tutoring Request Has Been Accepted!',
    text: lines(
      `Hi ${request.studentFirstName},`,
      '',
      'Great news — your tutoring request has been accepted! Here are the details:',
      '',
      `  Tutor:   ${request.tutorName ?? ''}`,
      `  Subject: ${request.subject} – ${request.className}`,
      `  Date:    ${formatDateOnly(request.preferredDate, { year: 'numeric', month: 'long', day: 'numeric' })}`,
      `  Period:  ${request.preferredPeriod}`,
      '',
      request.responseMessage ? `Message from your tutor: "${request.responseMessage}"` : null,
      request.responseMessage ? '' : null,
      'Please make sure to show up on time. Good luck!',
      '',
      '— Peer Tutoring Team',
    ),
  });
}

// To a tutor, with their days missed so far (the lead's absence notices).
export async function sendAbsenceNotice({ email, name, absenceCount }: { email: string; name: string; absenceCount: number }) {
  const plural = absenceCount !== 1 ? 's' : '';
  const asOf = new Date().toLocaleDateString('en-US', { timeZone: 'America/Chicago' });
  await sendEmail({
    to: email,
    subject: `Peer Tutoring – Absence Notice (${absenceCount} missed session${plural})`,
    text: lines(
      `Hi ${name},`,
      '',
      `Our records show you have ${absenceCount} unexcused absence${plural} as of ${asOf}.`,
      '',
      'Please reach out to your tutor lead or program coordinator if you believe this is an error, or to arrange a makeup session.',
      '',
      'Thank you,',
      'Peer Tutoring Program',
    ),
  });
}

// A lead's message to several tutors, as Bcc so they don't see each other's addresses.
export async function sendTutorMessage({ bcc, subject, text }: { bcc: string[]; subject: string; text: string }) {
  await sendEmail({ bcc, subject, text });
}
