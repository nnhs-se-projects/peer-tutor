'use client';

import { useActionState } from 'react';
import { sendAbsenceNotices } from '@/app/lib/actions/notifications';
import { SendResult } from '@/app/lib/definitions';

// "Notify" on one row of the absence list.
export default function NotifyButton({ tutorId }: { tutorId: string }) {
  const [state, formAction, isPending] = useActionState(
    async (): Promise<SendResult> => sendAbsenceNotices([tutorId]),
    {} as SendResult,
  );
  if (state.ok && state.sent?.length) return <span className="font-medium text-green-700">Sent ✓</span>;
  return (
    <form action={formAction} className="flex flex-col items-start gap-1">
      <button disabled={isPending} className="rounded bg-orange-500 px-3 py-1 text-sm font-medium text-white hover:bg-orange-600 disabled:opacity-50">
        {isPending ? 'Sending…' : 'Notify'}
      </button>
      {state.message && !state.ok && <span className="text-xs text-red-600">{state.failed?.[0]?.reason ?? state.message}</span>}
    </form>
  );
}
