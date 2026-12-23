'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { saveMyExpertise } from '@/app/lib/actions/tutors';
import { FormState, Tutor } from '@/app/lib/definitions';
import { GRADES, LUNCH_PERIODS, WEEKDAYS } from '@/app/lib/courses';
import FieldErrors, { FormMessage } from '@/app/ui/field-errors';
import { inputClass, labelClass } from '@/app/ui/form-styles';
import ClassPicker from '@/app/ui/tutors/class-picker';

const initialState: FormState = { message: null, errors: {} };

// A tutor record: name, grade, new or returning, lunch, days and classes.
// - A tutor's own form (the default): the ID can only be entered on the first save, and the
//   email is the account's.
// - An admin's form (`admin`, with createTutor or updateTutor as `action`) also sets the
//   email, the ID, Active and the sessions from before the site.
export default function ExpertiseForm({
  tutor,
  email = '',
  admin = false,
  action = saveMyExpertise,
  submitLabel = 'Submit',
}: {
  tutor: Tutor | null;
  email?: string;
  admin?: boolean;
  action?: (prevState: FormState, formData: FormData) => Promise<FormState>;
  submitLabel?: string;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);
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
          {tutor && !admin ? (
            <input id="studentId" value={tutor.studentId} readOnly className={inputClass} />
          ) : (
            <input id="studentId" name="studentId" inputMode="numeric" defaultValue={text('studentId', tutor?.studentId)} className={inputClass} aria-describedby="studentId-error" />
          )}
        </Field>
        <Field id="email" label="Email" errors={errors.email}>
          {admin ? (
            <input id="email" name="email" type="email" defaultValue={text('email', tutor?.email)} className={inputClass} aria-describedby="email-error" />
          ) : (
            <input id="email" value={email} readOnly className={inputClass} />
          )}
        </Field>
        {admin && (
          <>
            <Field id="pastSessionCount" label="Sessions before the site" errors={errors.pastSessionCount}>
              <input
                id="pastSessionCount"
                name="pastSessionCount"
                type="number"
                min={0}
                defaultValue={text('pastSessionCount', tutor?.pastSessionCount ?? 0)}
                className={inputClass}
                aria-describedby="pastSessionCount-error"
              />
            </Field>
            <label className="flex items-center gap-2 self-end pb-2 text-gray-800">
              <input
                type="checkbox"
                name="isActive"
                defaultChecked={submitted ? submitted.isActive === 'on' : (tutor?.isActive ?? true)}
                className="h-4 w-4"
              />
              Active (on the attendance page, the request board and Find a tutor)
            </label>
          </>
        )}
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
      {state.link && (
        <Link href={state.link.href} className="inline-block text-blue-600 underline">
          {state.link.label}
        </Link>
      )}
      <button
        disabled={isPending}
        className="w-full rounded-lg bg-tutor-orange px-4 py-3 font-bold text-white transition-colors hover:bg-orange-600 disabled:opacity-50"
      >
        {isPending ? 'Saving…' : submitLabel}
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
