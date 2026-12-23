'use client';

import { useActionState } from 'react';
import { saveMyExpertise } from '@/app/lib/actions/tutors';
import { FormState, Tutor } from '@/app/lib/definitions';
import { GRADES, LUNCH_PERIODS, WEEKDAYS } from '@/app/lib/courses';
import FieldErrors, { FormMessage } from '@/app/ui/field-errors';
import { inputClass, labelClass } from '@/app/ui/form-styles';
import ClassPicker from '@/app/ui/tutors/class-picker';

const initialState: FormState = { message: null, errors: {} };

// The signed-in tutor's own record: name, grade, new or returning, lunch, days and
// classes. The ID can only be entered on the first save; the email is the account's.
export default function ExpertiseForm({ tutor, email }: { tutor: Tutor | null; email: string }) {
  const [state, formAction, isPending] = useActionState(saveMyExpertise, initialState);
  const errors = state.errors ?? {};

  // After a failed save, show what was submitted; otherwise the saved record.
  const submitted = state.values;
  const text = (name: string, saved: string | number | undefined) => String(submitted?.[name] ?? saved ?? '');
  const list = (name: string, saved: string[] | undefined) =>
    submitted ? ([] as string[]).concat(submitted[name] ?? []) : (saved ?? []);
  const savedReturning = tutor ? (tutor.returning ? 'returning' : 'new') : undefined;

  return (
    // A new key after each result makes the radios and checkboxes take their new defaults.
    <form key={JSON.stringify(state)} action={formAction} className="space-y-6">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Field id="firstName" label="First Name" errors={errors.firstName}>
          <input id="firstName" name="firstName" defaultValue={text('firstName', tutor?.firstName)} className={inputClass} aria-describedby="firstName-error" />
        </Field>
        <Field id="lastName" label="Last Name" errors={errors.lastName}>
          <input id="lastName" name="lastName" defaultValue={text('lastName', tutor?.lastName)} className={inputClass} aria-describedby="lastName-error" />
        </Field>
        <Field id="studentId" label="ID Number" errors={errors.studentId}>
          {tutor ? (
            <input id="studentId" value={tutor.studentId} readOnly className={inputClass} />
          ) : (
            <input id="studentId" name="studentId" inputMode="numeric" defaultValue={text('studentId', undefined)} className={inputClass} aria-describedby="studentId-error" />
          )}
        </Field>
        <Field id="email" label="Email" errors={undefined}>
          <input id="email" value={email} readOnly className={inputClass} />
        </Field>
      </div>

      <Choices name="grade" label="Grade" errors={errors.grade} options={GRADES.map(String)} checked={[text('grade', tutor?.grade)]} />
      <Choices
        name="returning"
        label="New or Returning"
        errors={errors.returning}
        options={['new', 'returning']}
        labels={{ new: 'New', returning: 'Returning' }}
        checked={[text('returning', savedReturning)]}
      />
      <Choices name="lunchPeriod" label="Lunch Period" errors={errors.lunchPeriod} options={LUNCH_PERIODS.map(String)} checked={[text('lunchPeriod', tutor?.lunchPeriod)]} />
      <Choices
        name="daysAvailable"
        label="Tutoring Days (select 2 or 3)"
        errors={errors.daysAvailable}
        options={[...WEEKDAYS]}
        checked={list('daysAvailable', tutor?.daysAvailable)}
        multiple
      />

      <div>
        <ClassPicker defaultClasses={list('classes', tutor?.classes)} />
        <FieldErrors id="classes-error" errors={errors.classes} />
      </div>

      <FormMessage ok={state.ok} message={state.message} />
      <button
        disabled={isPending}
        className="w-full rounded-lg bg-tutor-orange px-4 py-3 font-bold text-white transition-colors hover:bg-orange-600 disabled:opacity-50"
      >
        {isPending ? 'Saving…' : 'Submit'}
      </button>
    </form>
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

// A row of radio buttons (or checkboxes with `multiple`).
function Choices({
  name,
  label,
  options,
  labels,
  checked,
  errors,
  multiple = false,
}: {
  name: string;
  label: string;
  options: string[];
  labels?: Record<string, string>;
  checked: string[];
  errors?: string[];
  multiple?: boolean;
}) {
  return (
    <fieldset aria-describedby={`${name}-error`}>
      <legend className={labelClass}>{label}</legend>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {options.map((option) => (
          <label key={option} className="flex items-center gap-2 text-gray-800">
            <input type={multiple ? 'checkbox' : 'radio'} name={name} value={option} defaultChecked={checked.includes(option)} />
            {labels?.[option] ?? option}
          </label>
        ))}
      </div>
      <FieldErrors id={`${name}-error`} errors={errors} />
    </fieldset>
  );
}
