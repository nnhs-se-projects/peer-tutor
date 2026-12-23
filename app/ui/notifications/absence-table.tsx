'use client';

import { useActionState, useRef, useState } from 'react';
import { sendAbsenceNoticesAbove } from '@/app/lib/actions/notifications';
import { SendResult, TutorAbsence } from '@/app/lib/definitions';
import ConfirmDialog from '@/app/ui/confirm-dialog';
import NotifyButton from '@/app/ui/notifications/notify-button';

// The tutors at or above the threshold, each with Notify, and "Notify All Listed".
export default function AbsenceTable({ tutors, min }: { tutors: TutorAbsence[]; min: number }) {
  const [state, formAction, isPending] = useActionState(sendAbsenceNoticesAbove, {} as SendResult);
  const [confirming, setConfirming] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  return (
    <div>
      <form ref={form} action={formAction} className="mb-4">
        <input type="hidden" name="min" value={min} />
        <button
          type="button"
          disabled={tutors.length === 0 || isPending}
          onClick={() => setConfirming(true)}
          className="rounded-lg bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-gray-400"
        >
          {isPending ? 'Sending…' : 'Notify All Listed'}
        </button>
      </form>
      <ConfirmDialog
        open={confirming}
        message={`Send an absence notice to all ${tutors.length} tutor${tutors.length === 1 ? '' : 's'} listed?`}
        confirmLabel="Send"
        cancelLabel="Cancel"
        onConfirm={() => {
          setConfirming(false);
          form.current?.requestSubmit();
        }}
        onCancel={() => setConfirming(false)}
      />
      <div className="overflow-x-auto rounded-lg shadow">
        <table className="min-w-full bg-white text-left text-sm">
          <thead className="bg-tutor-orange text-white">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Absences</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {tutors.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-gray-500">
                  No tutors have {min} or more absences.
                </td>
              </tr>
            ) : (
              tutors.map((tutor) => (
                <tr key={tutor._id} className="border-t border-gray-100 odd:bg-white even:bg-orange-50/50">
                  <td className="px-4 py-2">{tutor.name}</td>
                  <td className="px-4 py-2">{tutor.email}</td>
                  <td className="px-4 py-2">{tutor.daysMissed}</td>
                  <td className="px-4 py-2">
                    <NotifyButton tutorId={tutor._id} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div aria-live="polite" className="mt-3">
        {state.message && (
          <div className={`rounded-lg px-4 py-3 text-sm ${state.ok ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'}`}>
            <p>{state.message}</p>
            {state.failed?.map((failure) => (
              <p key={failure.name}>
                {failure.name}: {failure.reason}
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
