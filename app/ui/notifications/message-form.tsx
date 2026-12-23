'use client';

import { useActionState, useState } from 'react';
import { sendTutorMessage } from '@/app/lib/actions/notifications';
import { SendResult, TutorContact } from '@/app/lib/definitions';
import { LUNCH_PERIODS } from '@/app/lib/courses';
import FieldErrors, { FormMessage } from '@/app/ui/field-errors';
import { inputClass, labelClass } from '@/app/ui/form-styles';

// "Send a Custom Notification Email": filter the tutors by name, class and lunch period,
// check any number of them, and send one message with all of them as Bcc.
export default function MessageForm({ tutors }: { tutors: TutorContact[] }) {
  const [state, formAction, isPending] = useActionState(sendTutorMessage, {} as SendResult);
  const [name, setName] = useState('');
  const [className, setClassName] = useState('');
  const [period, setPeriod] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const errors = state.errors ?? {};

  const shown = tutors.filter(
    (tutor) =>
      tutor.name.toLowerCase().includes(name.trim().toLowerCase()) &&
      (!className.trim() || tutor.classes.some((c) => c.toLowerCase().includes(className.trim().toLowerCase()))) &&
      (!period || String(tutor.lunchPeriod) === period),
  );
  const toggle = (email: string, checked: boolean) =>
    setChosen((current) => (checked ? [...current, email] : current.filter((e) => e !== email)));

  return (
    <form action={formAction} className="space-y-4">
      <fieldset aria-describedby="to-error">
        <legend className={labelClass}>Recipients (tutors)</legend>
        <div className="mb-2 grid grid-cols-1 gap-2 md:grid-cols-3">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Search by name" aria-label="Search by name" className={inputClass} />
          <input value={className} onChange={(e) => setClassName(e.target.value)} placeholder="Filter by class (e.g., Calculus BC)" aria-label="Filter by class" className={inputClass} />
          <select value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Filter by lunch period" className={inputClass}>
            <option value="">Any period</option>
            {LUNCH_PERIODS.map((p) => (
              <option key={p} value={p}>
                Period {p}
              </option>
            ))}
          </select>
        </div>
        <div className="max-h-64 overflow-y-auto rounded-lg border border-gray-300 bg-white p-2">
          {shown.length === 0 && <p className="p-2 text-sm text-gray-500">No tutors match those filters.</p>}
          {shown.map((tutor) => (
            <label key={tutor._id} className="flex items-center gap-2 px-2 py-1 text-gray-800">
              <input type="checkbox" checked={chosen.includes(tutor.email)} onChange={(e) => toggle(tutor.email, e.target.checked)} />
              {tutor.name} ({tutor.email})
            </label>
          ))}
        </div>
        {/* Chosen tutors stay chosen when the filters hide them. */}
        {chosen.map((email) => (
          <input key={email} type="hidden" name="to" value={email} />
        ))}
        <p className="mt-1 text-sm text-gray-600">{chosen.length} tutor{chosen.length === 1 ? '' : 's'} chosen.</p>
        <FieldErrors id="to-error" errors={errors.to} />
      </fieldset>
      <div>
        <label htmlFor="subject" className={labelClass}>
          Subject
        </label>
        <input id="subject" name="subject" defaultValue="Peer Tutoring Notification" className={inputClass} aria-describedby="subject-error" />
        <FieldErrors id="subject-error" errors={errors.subject} />
      </div>
      <div>
        <label htmlFor="message" className={labelClass}>
          Message
        </label>
        <textarea id="message" name="message" rows={5} defaultValue="Hello! This is a notification from the peer tutoring program." className={inputClass} aria-describedby="message-error" />
        <FieldErrors id="message-error" errors={errors.message} />
      </div>
      <FormMessage ok={state.ok} message={state.message} />
      <button disabled={isPending} className="rounded-lg bg-tutor-sky px-6 py-2 font-medium text-white hover:bg-blue-800 disabled:opacity-50">
        {isPending ? 'Sending…' : 'Send Email'}
      </button>
    </form>
  );
}
