'use client';

import { useActionState, useRef, useState } from 'react';
import Link from 'next/link';
import { PencilIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import { deleteTutor } from '@/app/lib/actions/tutors';
import { FormState } from '@/app/lib/definitions';
import ConfirmDialog from '@/app/ui/confirm-dialog';

export function AddTutor() {
  return (
    <Link href="/tutors/create" className="inline-flex items-center gap-2 rounded-lg bg-tutor-green px-4 py-2 font-medium text-white hover:bg-green-800">
      <PlusIcon className="h-5 w-5" /> Add Tutor
    </Link>
  );
}

export function EditTutor({ id }: { id: string }) {
  return (
    <Link href={`/tutors/${id}/edit`} className="rounded-md border border-gray-300 p-2 hover:bg-gray-100" aria-label="Edit">
      <PencilIcon className="w-5" />
    </Link>
  );
}

// Delete, after a confirm (legacy: "Delete <name>? This cannot be undone.").
export function DeleteTutor({ id, name }: { id: string; name: string }) {
  const [state, formAction, isPending] = useActionState(async (): Promise<FormState> => deleteTutor(id), {} as FormState);
  const [confirming, setConfirming] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={formAction}>
      <button type="button" disabled={isPending} onClick={() => setConfirming(true)} className="rounded-md border border-gray-300 p-2 hover:bg-red-50 disabled:opacity-50" aria-label={`Delete ${name}`}>
        <TrashIcon className="w-5 text-red-600" />
      </button>
      {state.message && !state.ok && <p className="text-xs text-red-600">{state.message}</p>}
      <ConfirmDialog
        open={confirming}
        message={`Delete ${name}? This cannot be undone. Their sessions stay on the session table.`}
        confirmLabel="Delete"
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
