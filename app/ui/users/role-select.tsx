'use client';

import { useActionState, useState } from 'react';
import { changeRole } from '@/app/lib/actions/users';
import { FormState } from '@/app/lib/definitions';
import { Role, ROLE_LABELS, ROLES } from '@/app/lib/roles';

// A user's role, with Save. The developer option is only offered to someone acting as a
// developer; a developer's row (and your own) is read-only otherwise.
export default function RoleSelect({
  userId,
  role,
  canManageDevelopers,
  isSelf,
}: {
  userId: string;
  role: Role;
  canManageDevelopers: boolean;
  isSelf: boolean;
}) {
  const [state, formAction, isPending] = useActionState(changeRole.bind(null, userId), {} as FormState);
  const [chosen, setChosen] = useState<Role>(role);
  const locked = isSelf || (role === 'developer' && !canManageDevelopers);
  const options = ROLES.filter((r) => r !== 'developer' || canManageDevelopers || role === 'developer');

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <select
        name="role"
        value={chosen}
        disabled={locked}
        onChange={(event) => setChosen(event.target.value as Role)}
        aria-label="Role"
        title={isSelf ? "You can't change your own role." : locked ? "Only a developer can change a developer's role." : undefined}
        className="rounded border border-gray-300 px-2 py-1 disabled:bg-gray-100 disabled:text-gray-500"
      >
        {options.map((r) => (
          <option key={r} value={r}>
            {ROLE_LABELS[r]}
          </option>
        ))}
      </select>
      {!locked && (
        <button disabled={isPending || chosen === role} className="rounded bg-tutor-sky px-3 py-1 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-40">
          {isPending ? 'Saving…' : 'Save'}
        </button>
      )}
      {state.message && <span className={`text-xs ${state.ok ? 'text-green-700' : 'text-red-600'}`}>{state.message}</span>}
    </form>
  );
}
