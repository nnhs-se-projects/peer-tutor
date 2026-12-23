'use client';

import { useActionState, useRef, useState } from 'react';
import { startNewSemester } from '@/app/lib/actions/attendance';
import { FormState } from '@/app/lib/definitions';
import { formatDateOnly } from '@/app/lib/dates';
import ConfirmDialog from '@/app/ui/confirm-dialog';
import FieldErrors, { FormMessage } from '@/app/ui/field-errors';
import { inputClass, labelClass } from '@/app/ui/form-styles';

// The semester start, and "Start a new semester" (with a confirm): days missed count from
// the new date. Earlier records are kept.
export default function SemesterForm({ semesterStart, today }: { semesterStart: string | null; today: string }) {
  const [state, formAction, isPending] = useActionState(startNewSemester, {} as FormState);
  const [confirming, setConfirming] = useState(false);
  const [date, setDate] = useState(today);
  const form = useRef<HTMLFormElement>(null);

  return (
    <form ref={form} action={formAction} className="space-y-4">
      <p className="text-gray-700">
        Days missed count from{' '}
        <strong>{semesterStart ? formatDateOnly(semesterStart, { dateStyle: 'long' }) : 'the first record (no semester start is set)'}</strong>.
      </p>
      <div className="max-w-xs">
        <label htmlFor="semesterStart" className={labelClass}>
          New semester starts on
        </label>
        <input id="semesterStart" name="semesterStart" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} aria-describedby="semesterStart-error" />
        <FieldErrors id="semesterStart-error" errors={state.errors?.semesterStart} />
      </div>
      <button
        type="button"
        disabled={isPending || !date}
        onClick={() => setConfirming(true)}
        className="rounded-lg bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700 disabled:opacity-50"
      >
        {isPending ? 'Starting…' : 'Start a new semester'}
      </button>
      <FormMessage ok={state.ok} message={state.message} />
      <ConfirmDialog
        open={confirming}
        message={`Start a new semester on ${date ? formatDateOnly(date, { dateStyle: 'long' }) : ''}? Every tutor's days missed will count from that date.`}
        confirmLabel="Start it"
        cancelLabel="Cancel"
        onConfirm={() => {
          setConfirming(false);
          form.current?.requestSubmit();
        }}
        onCancel={() => setConfirming(false)}
      />
    </form>
  );
}
