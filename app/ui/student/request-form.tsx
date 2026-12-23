'use client';

import { useActionState } from 'react';
import { createRequest } from '@/app/lib/actions/requests';
import { FormState } from '@/app/lib/definitions';
import { GRADES, LUNCH_PERIODS } from '@/app/lib/courses';
import FieldErrors, { FormMessage } from '@/app/ui/field-errors';
import { inputClass, labelClass } from '@/app/ui/form-styles';
import SubjectClassSelect from '@/app/ui/student/subject-class-select';

const initialState: FormState = { message: null, errors: {} };

// "Request Tutoring": every request goes on the board of the tutors who list the class.
export default function RequestForm({ today }: { today: string }) {
  const [state, formAction, isPending] = useActionState(createRequest, initialState);
  const errors = state.errors ?? {};
  // What was typed, shown again when the request comes back with errors.
  const value = (name: string) => String(state.values?.[name] ?? '');

  return (
    <>
      {/* After a request is sent, a fresh form replaces the filled-in one. */}
      <form key={state.ok ? state.message : 'form'} action={formAction} className="space-y-4">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Field id="studentFirstName" label="Your First Name" errors={errors.studentFirstName}>
            <input id="studentFirstName" name="studentFirstName" defaultValue={value('studentFirstName')} className={inputClass} aria-describedby="studentFirstName-error" />
          </Field>
          <Field id="studentLastName" label="Your Last Name" errors={errors.studentLastName}>
            <input id="studentLastName" name="studentLastName" defaultValue={value('studentLastName')} className={inputClass} aria-describedby="studentLastName-error" />
          </Field>
          <Field id="studentNumber" label="Your Student ID (optional)" errors={errors.studentNumber}>
            <input id="studentNumber" name="studentNumber" defaultValue={value('studentNumber')} inputMode="numeric" className={inputClass} aria-describedby="studentNumber-error" />
          </Field>
          <Field id="studentGrade" label="Your Grade (optional)" errors={errors.studentGrade}>
            <select id="studentGrade" name="studentGrade" defaultValue={value('studentGrade')} className={inputClass} aria-describedby="studentGrade-error">
              <option value="">Select your grade</option>
              {GRADES.map((grade) => (
                <option key={grade} value={grade}>
                  {grade}
                </option>
              ))}
            </select>
          </Field>
          <SubjectClassSelect
            idPrefix="request"
            defaultSubject={value('subject')}
            defaultClass={value('className')}
            errors={{ subject: errors.subject, className: errors.className }}
          />
          <Field id="topic" label="Topic/Assignment" errors={errors.topic}>
            <input id="topic" name="topic" defaultValue={value('topic')} className={inputClass} aria-describedby="topic-error" />
          </Field>
          <Field id="preferredDate" label="Preferred Date" errors={errors.preferredDate}>
            <input id="preferredDate" name="preferredDate" type="date" defaultValue={value('preferredDate') || today} className={inputClass} aria-describedby="preferredDate-error" />
          </Field>
          <Field id="preferredPeriod" label="Lunch Period" errors={errors.preferredPeriod}>
            <select id="preferredPeriod" name="preferredPeriod" defaultValue={value('preferredPeriod')} className={inputClass} aria-describedby="preferredPeriod-error">
              <option value="">Select a lunch period</option>
              {LUNCH_PERIODS.map((period) => (
                <option key={period} value={period}>
                  {period}
                </option>
              ))}
            </select>
          </Field>
          <Field id="notes" label="Additional Notes" errors={errors.notes}>
            <textarea id="notes" name="notes" defaultValue={value('notes')} className={`${inputClass} min-h-[100px]`} aria-describedby="notes-error" />
          </Field>
        </div>
        <button
          disabled={isPending}
          className="w-full rounded-lg bg-orange-500 px-4 py-2 font-medium text-white transition-colors hover:bg-orange-600 disabled:opacity-50"
        >
          {isPending ? 'Sending…' : 'Submit Request'}
        </button>
      </form>
      <div className="mt-4">
        <FormMessage ok={state.ok} message={state.message} />
      </div>
    </>
  );
}

function Field({ id, label, errors, children }: { id: string; label: string; errors?: string[]; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children}
      <FieldErrors id={`${id}-error`} errors={errors} />
    </div>
  );
}
