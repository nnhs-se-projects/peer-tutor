'use client';

import { useState } from 'react';
import { COURSES, DEPARTMENTS, isDepartment } from '@/app/lib/courses';
import FieldErrors from '@/app/ui/field-errors';
import { inputClass, labelClass } from '@/app/ui/form-styles';

// A subject select and a class select whose options follow the chosen subject. Used by
// "Find a tutor" and the request form; the field names are `subject` and `classField`.
export default function SubjectClassSelect({
  idPrefix,
  classField = 'className',
  defaultSubject = '',
  defaultClass = '',
  errors,
}: {
  idPrefix: string;
  classField?: string;
  defaultSubject?: string;
  defaultClass?: string;
  errors?: { subject?: string[]; className?: string[] };
}) {
  const [subject, setSubject] = useState(isDepartment(defaultSubject) ? defaultSubject : '');
  const classes = isDepartment(subject) ? COURSES[subject].classes : [];

  return (
    <>
      <div>
        <label htmlFor={`${idPrefix}-subject`} className={labelClass}>
          Subject
        </label>
        <select
          id={`${idPrefix}-subject`}
          name="subject"
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          className={inputClass}
          aria-describedby={`${idPrefix}-subject-error`}
        >
          <option value="">Select a subject</option>
          {DEPARTMENTS.map((department) => (
            <option key={department} value={department}>
              {department}
            </option>
          ))}
        </select>
        <FieldErrors id={`${idPrefix}-subject-error`} errors={errors?.subject} />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-class`} className={labelClass}>
          Class
        </label>
        {/* A new subject starts a new class select, so a stale class is never sent. */}
        <select
          key={subject}
          id={`${idPrefix}-class`}
          name={classField}
          defaultValue={subject === defaultSubject ? defaultClass : ''}
          className={inputClass}
          aria-describedby={`${idPrefix}-class-error`}
        >
          <option value="">Select a class</option>
          {classes.map((className) => (
            <option key={className} value={className}>
              {className}
            </option>
          ))}
        </select>
        <FieldErrors id={`${idPrefix}-class-error`} errors={errors?.className} />
      </div>
    </>
  );
}
