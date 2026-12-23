'use client';

import { useActionState } from 'react';
import { claimRequest } from '@/app/lib/actions/requests';
import { FormState } from '@/app/lib/definitions';
import { FormMessage } from '@/app/ui/field-errors';
import { inputClass } from '@/app/ui/form-styles';

const initialState: FormState = { message: null };

// "Take Request", with an optional message to the student (legacy asked with prompt()).
export default function ClaimRequestForm({ requestId }: { requestId: string }) {
  const claimThisRequest = claimRequest.bind(null, requestId);
  const [state, formAction, isPending] = useActionState(claimThisRequest, initialState);

  return (
    <form action={formAction} className="mt-3 space-y-3">
      <details>
        <summary className="cursor-pointer text-sm text-gray-600">Add a message for the student (optional)</summary>
        <label htmlFor={`message-${requestId}`} className="sr-only">
          Message for the student
        </label>
        <textarea
          id={`message-${requestId}`}
          name="responseMessage"
          maxLength={500}
          placeholder="e.g. See you in the library at the start of lunch!"
          className={`${inputClass} mt-2`}
        />
      </details>
      <button
        disabled={isPending}
        className="rounded-lg bg-indigo-500 px-4 py-2 text-white transition-colors hover:bg-indigo-600 disabled:opacity-50"
      >
        {isPending ? 'Taking…' : 'Take Request'}
      </button>
      <FormMessage ok={state.ok} message={state.message} />
    </form>
  );
}
