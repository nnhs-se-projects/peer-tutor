'use client';

import { useActionState, useState } from 'react';
import { logSession } from '@/app/lib/actions/sessions';
import { FormState, Tutor, TutoringRequest } from '@/app/lib/definitions';
import { COURSES, DEPARTMENTS, isDepartment, SESSION_FOCUSES, SESSION_PERIODS, sessionPeriodForLunch } from '@/app/lib/courses';
import { formatDateOnly } from '@/app/lib/dates';
import { lastFirst } from '@/app/lib/utils';
import FieldErrors, { FormMessage } from '@/app/ui/field-errors';
import { inputClass, labelClass } from '@/app/ui/form-styles';

const initialState: FormState = { message: null, errors: {} };

type Fields = {
  requestId: string;
  date: string;
  period: string;
  department: string;
  className: string;
  teacher: string;
  focus: string;
  workAccomplished: string;
  tuteeName: string;
  isMakeup: boolean;
};

// The fields a claimed request fills in, as tutorForm.js did: the student as "Last, First",
// the subject and class, the date, the period (4 -> 4th) and the topic.
function fromRequest(request: TutoringRequest, current: Fields): Fields {
  return {
    ...current,
    requestId: request._id,
    tuteeName: lastFirst(request.studentFirstName, request.studentLastName),
    department: isDepartment(request.subject) ? request.subject : current.department,
    className: request.className,
    teacher: '',
    date: request.preferredDate,
    period: sessionPeriodForLunch(request.preferredPeriod),
    workAccomplished: request.topic,
  };
}

export default function SessionForm({
  tutor,
  requests,
  initialRequestId,
  today,
}: {
  tutor: Tutor;
  requests: TutoringRequest[];
  initialRequestId: string;
  today: string;
}) {
  const [state, formAction, isPending] = useActionState(logSession, initialState);
  const errors = state.errors ?? {};

  // The fields are controlled, so choosing a request can fill them in.
  const blank: Fields = {
    requestId: '',
    date: today,
    period: sessionPeriodForLunch(tutor.lunchPeriod),
    department: '',
    className: '',
    teacher: '',
    focus: '',
    workAccomplished: '',
    tuteeName: '',
    isMakeup: false,
  };
  const initialRequest = requests.find((request) => request._id === initialRequestId);
  const [fields, setFields] = useState<Fields>(initialRequest ? fromRequest(initialRequest, blank) : blank);
  const set = (name: keyof Fields) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFields((current) => ({ ...current, [name]: event.target.value }));

  const department = isDepartment(fields.department) ? COURSES[fields.department] : null;

  return (
    <form action={formAction} className="space-y-6">
      {requests.length > 0 && (
        <div>
          <label htmlFor="requestId" className={labelClass}>
            Fill from a request you took
          </label>
          <select
            id="requestId"
            name="requestId"
            value={fields.requestId}
            onChange={(event) => {
              const request = requests.find((r) => r._id === event.target.value);
              setFields((current) => (request ? fromRequest(request, current) : { ...current, requestId: '' }));
            }}
            className={inputClass}
            aria-describedby="requestId-error"
          >
            <option value="">-- Select a request (optional) --</option>
            {requests.map((request) => (
              <option key={request._id} value={request._id}>
                {request.studentFirstName} {request.studentLastName} — {request.subject} ({request.className}) —{' '}
                {formatDateOnly(request.preferredDate)}
              </option>
            ))}
          </select>
          <FieldErrors id="requestId-error" errors={errors.requestId} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-gray-800">Tutor</h2>
          <div>
            <label htmlFor="tutorName" className={labelClass}>
              Tutor
            </label>
            <input id="tutorName" value={`${tutor.firstName} ${tutor.lastName}`} readOnly className={inputClass} />
          </div>
          <div>
            <label htmlFor="tutorStudentId" className={labelClass}>
              Tutor ID
            </label>
            <input id="tutorStudentId" value={tutor.studentId} readOnly className={inputClass} />
          </div>
          <Field id="date" label="Date" errors={errors.date}>
            <input id="date" name="date" type="date" value={fields.date} onChange={set('date')} className={inputClass} aria-describedby="date-error" />
          </Field>
          <Field id="period" label="Session Period" errors={errors.period}>
            <select id="period" name="period" value={fields.period} onChange={set('period')} className={inputClass} aria-describedby="period-error">
              <option value="">Select a Period</option>
              {SESSION_PERIODS.map((period) => (
                <option key={period} value={period}>
                  {period}
                </option>
              ))}
            </select>
          </Field>
          <Field id="department" label="Department" errors={errors.department}>
            <select
              id="department"
              name="department"
              value={fields.department}
              onChange={(event) => setFields((current) => ({ ...current, department: event.target.value, className: '', teacher: '' }))}
              className={inputClass}
              aria-describedby="department-error"
            >
              <option value="">Select a Department</option>
              {DEPARTMENTS.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
          <Field id="className" label="Class" errors={errors.className}>
            <select id="className" name="className" value={fields.className} onChange={set('className')} className={inputClass} aria-describedby="className-error">
              <option value="">Select a Class</option>
              {department?.classes.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
          <Field id="teacher" label="Teacher" errors={errors.teacher}>
            <select id="teacher" name="teacher" value={fields.teacher} onChange={set('teacher')} className={inputClass} aria-describedby="teacher-error">
              <option value="">Select a Teacher</option>
              {department?.teachers.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
          <Field id="focus" label="Session Focus" errors={errors.focus}>
            <select id="focus" name="focus" value={fields.focus} onChange={set('focus')} className={inputClass} aria-describedby="focus-error">
              <option value="">Select a Focus</option>
              {SESSION_FOCUSES.map((focus) => (
                <option key={focus.value} value={focus.value}>
                  {focus.label}
                </option>
              ))}
            </select>
          </Field>
          <Field id="workAccomplished" label="Assignment and Work Accomplished" errors={errors.workAccomplished}>
            <input
              id="workAccomplished"
              name="workAccomplished"
              value={fields.workAccomplished}
              onChange={set('workAccomplished')}
              className={inputClass}
              aria-describedby="workAccomplished-error"
            />
          </Field>
          <label className="flex items-center gap-2 text-gray-700">
            <input
              type="checkbox"
              name="isMakeup"
              checked={fields.isMakeup}
              onChange={(event) => setFields((current) => ({ ...current, isMakeup: event.target.checked }))}
              className="h-4 w-4"
            />
            This is a makeup session
          </label>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-bold text-gray-800">Tutee</h2>
          <Field id="tuteeName" label="Tutee Name (Last Name, First Name)" errors={errors.tuteeName}>
            <input
              id="tuteeName"
              name="tuteeName"
              placeholder="e.g. Doe, Jane"
              value={fields.tuteeName}
              onChange={set('tuteeName')}
              className={inputClass}
              aria-describedby="tuteeName-error"
            />
          </Field>
        </div>
      </div>

      <FormMessage ok={state.ok} message={state.message} />
      <button
        disabled={isPending}
        className="w-full rounded-lg bg-tutor-sky px-4 py-3 font-bold text-white transition-colors hover:bg-blue-800 disabled:opacity-50"
      >
        {isPending ? 'Submitting…' : 'Submit'}
      </button>
    </form>
  );
}

function Field({ id, label, errors, children }: { id: string; label: string; errors?: string[]; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children}
      <FieldErrors id={`${id}-error`} errors={errors} />
    </div>
  );
}
