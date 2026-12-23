'use client';

import { useActionState } from 'react';
import { addUser } from '@/app/lib/actions/users';
import { FormState } from '@/app/lib/definitions';
import { ROLE_LABELS, ROLES } from '@/app/lib/roles';
import FieldErrors, { FormMessage } from '@/app/ui/field-errors';
import { inputClass, labelClass } from '@/app/ui/form-styles';

// Add someone who hasn't signed in yet (a new teacher, say) with a role. Teachers used to
// be added in Atlas.
export default function AddUserForm({ canManageDevelopers }: { canManageDevelopers: boolean }) {
  const [state, formAction, isPending] = useActionState(addUser, {} as FormState);
  const value = (name: string) => String(state.values?.[name] ?? '');
  return (
    <form key={state.ok ? state.message : 'add-user'} action={formAction} className="space-y-3">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_200px_auto] md:items-end">
        <div>
          <label htmlFor="newEmail" className={labelClass}>
            District email
          </label>
          <input id="newEmail" name="email" type="email" defaultValue={value('email')} placeholder="name@naperville203.org" className={inputClass} aria-describedby="newEmail-error" />
        </div>
        <div>
          <label htmlFor="newRole" className={labelClass}>
            Role
          </label>
          <select id="newRole" name="role" defaultValue={value('role') || 'teacher'} className={inputClass}>
            {ROLES.filter((r) => r !== 'developer' || canManageDevelopers).map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </div>
        <button disabled={isPending} className="rounded-lg bg-tutor-green px-4 py-2 font-medium text-white hover:bg-green-800 disabled:opacity-50">
          {isPending ? 'Adding…' : 'Add Person'}
        </button>
      </div>
      <FieldErrors id="newEmail-error" errors={state.errors?.email} />
      <FormMessage ok={state.ok} message={state.message} />
    </form>
  );
}
