'use client';

import { useState } from 'react';
import { ALL_CLASSES } from '@/app/lib/courses';
import { inputClass, labelClass } from '@/app/ui/form-styles';

// "Classes I can tutor": type to search the catalog, then check classes. Unchecked classes
// only show up once you search, as in legacy; the chosen ones are listed on the right.
// Every checkbox stays in the form, so checked classes are sent even when hidden.
export default function ClassPicker({ defaultClasses }: { defaultClasses: string[] }) {
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<string[]>(defaultClasses);
  const search = query.trim().toLowerCase();

  const toggle = (className: string, checked: boolean) =>
    setChosen((current) => (checked ? [...current, className] : current.filter((c) => c !== className)));

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div>
        <label htmlFor="classSearch" className={labelClass}>
          Classes I can tutor
        </label>
        <input
          id="classSearch"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search for a class..."
          className={inputClass}
        />
        <fieldset className="mt-2 max-h-64 overflow-y-auto">
          <legend className="sr-only">Classes</legend>
          {ALL_CLASSES.map((className) => {
            const matches = search !== '' && className.toLowerCase().includes(search);
            return (
              <label key={className} className={`items-center gap-2 py-1 text-gray-800 ${matches ? 'flex' : 'hidden'}`}>
                <input
                  type="checkbox"
                  name="classes"
                  value={className}
                  checked={chosen.includes(className)}
                  onChange={(event) => toggle(className, event.target.checked)}
                />
                {className}
              </label>
            );
          })}
        </fieldset>
      </div>
      <div>
        <p className={labelClass}>Selected Classes</p>
        {chosen.length === 0 ? (
          <p className="text-sm text-gray-500">None yet.</p>
        ) : (
          <ul className="list-disc pl-5 text-gray-800">
            {chosen.map((className) => (
              <li key={className}>{className}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
