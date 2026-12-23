// The error messages for one form field, announced to screen readers. Give the input
// aria-describedby={id}, as in the journal's create-form.tsx.
export default function FieldErrors({ id, errors }: { id: string; errors?: string[] }) {
  return (
    <div id={id} aria-live="polite" aria-atomic="true">
      {errors?.map((error) => (
        <p key={error} className="mt-1 text-sm text-red-600">
          {error}
        </p>
      ))}
    </div>
  );
}

// A form's overall result: green when it worked, red when it didn't.
export function FormMessage({ ok, message }: { ok?: boolean; message?: string | null }) {
  return (
    <div aria-live="polite" aria-atomic="true">
      {message && (
        <p className={`rounded-lg px-4 py-3 text-sm ${ok ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'}`}>
          {message}
        </p>
      )}
    </div>
  );
}
