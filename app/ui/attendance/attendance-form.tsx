'use client';

import { useEffect, useState, useTransition } from 'react';
import clsx from 'clsx';
import { saveAttendance, SaveAttendanceInput } from '@/app/lib/actions/attendance';
import { AttendanceEntryView, AttendanceTutor } from '@/app/lib/definitions';
import { LUNCH_PERIODS, LunchPeriod } from '@/app/lib/courses';
import DataTable, { Column, DataRow } from '@/app/ui/data-table/data-table';
import { exportToSpreadsheet, exportToTextFile, ExportSheet } from '@/app/ui/data-table/export';
import ConfirmDialog from '@/app/ui/confirm-dialog';
import MakeupTable, { Makeup } from '@/app/ui/attendance/makeup-table';

type Mark = 'absent' | 'tardy' | 'present';
const MARKS: { status: Mark; label: string; color: string }[] = [
  { status: 'absent', label: 'A', color: 'bg-[#ff5252]' },
  { status: 'tardy', label: 'T', color: 'bg-[#fdd835]' },
  { status: 'present', label: 'P', color: 'bg-[#4caf50]' },
];
// The hint under Submit names the unmarked tutors when there are this few.
const MAX_NAMES_IN_HINT = 5;

const COLUMNS: Column[] = [
  { key: 'firstName', header: 'First Name', sortable: true, searchable: true },
  { key: 'lastName', header: 'Last Name', sortable: true, searchable: true },
  { key: 'daysMissed', header: 'Days Missed', sortable: true, searchable: true, numeric: true },
  { key: 'daysAvailable', header: 'Days Available', sortable: true, searchable: true },
  { key: 'attendance', header: 'Attendance', className: 'min-w-[185px]' },
];

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// The marks and makeups already saved today for a lunch period.
function fromSaved(entries: AttendanceEntryView[] = []) {
  const marks: Record<string, Mark> = {};
  const makeups: Record<string, Makeup> = {};
  for (const entry of entries) {
    if (!entry.tutorId) continue;
    if (entry.status === 'makeup')
      makeups[entry.tutorId] = { future: entry.futureMakeup, date: entry.futureAbsenceDate ?? '' };
    else marks[entry.tutorId] = entry.status;
  }
  return { marks, makeups };
}

// Take attendance for one lunch period today. See "The attendance form" in
// docs/next-port/architecture.md; it ports everything assets/js/attendance.js did.
export default function AttendanceForm({
  tutors,
  todayName,
  todayLabel,
  defaultLunch,
  saved,
}: {
  tutors: AttendanceTutor[];
  todayName: string;
  todayLabel: string;
  defaultLunch: LunchPeriod;
  saved: Partial<Record<LunchPeriod, AttendanceEntryView[]>>;
}) {
  const [lunch, setLunch] = useState<LunchPeriod>(defaultLunch);
  const [marks, setMarks] = useState(() => fromSaved(saved[defaultLunch]).marks);
  const [makeups, setMakeups] = useState(() => fromSaved(saved[defaultLunch]).makeups);
  const [search, setSearch] = useState('');
  const [unsaved, setUnsaved] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Marks exist only on this page until they're saved: warn before leaving it.
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);

  const inLunch = tutors.filter((tutor) => tutor.lunchPeriod === lunch);
  const scheduled = inLunch.filter((tutor) => tutor.daysAvailable.some((day) => day === todayName));
  const makeupCandidates = inLunch.filter((tutor) => !scheduled.includes(tutor));
  const unmarked = scheduled.filter((tutor) => !marks[tutor._id]);
  const chosenMakeups = makeupCandidates.filter((tutor) => makeups[tutor._id]);
  const canSubmit = unmarked.length === 0 && (scheduled.length > 0 || chosenMakeups.length > 0);

  let hint = '';
  if (unmarked.length) {
    hint = `Mark ${unmarked.length} more tutor${unmarked.length === 1 ? '' : 's'} to submit`;
    if (unmarked.length <= MAX_NAMES_IN_HINT)
      hint += `: ${unmarked.map((t) => `${t.firstName} ${t.lastName}`).join(', ')}`;
  }

  const changeLunch = (value: LunchPeriod) => {
    setLunch(value);
    const fresh = fromSaved(saved[value]);
    setMarks(fresh.marks);
    setMakeups(fresh.makeups);
  };
  // Clicking the selected mark clears it.
  const mark = (tutorId: string, status: Mark) => {
    setMarks((current) => {
      const next = { ...current };
      if (next[tutorId] === status) delete next[tutorId];
      else next[tutorId] = status;
      return next;
    });
    setUnsaved(true);
  };
  const setMakeup = (tutorId: string, makeup: Makeup | null) => {
    setMakeups((current) => {
      const next = { ...current };
      if (makeup) next[tutorId] = makeup;
      else delete next[tutorId];
      return next;
    });
    setUnsaved(true);
  };

  const rows: DataRow[] = scheduled.map((tutor) => {
    const status = marks[tutor._id];
    return {
      id: tutor._id,
      values: {
        firstName: tutor.firstName,
        lastName: tutor.lastName,
        daysMissed: tutor.daysMissed,
        daysAvailable: tutor.daysAvailable.join(', '),
        attendance: status ? capitalize(status) : 'Unmarked',
      },
      display: {
        attendance: (
          <div className="flex gap-2">
            {MARKS.map((option) => (
              <button
                key={option.status}
                type="button"
                aria-pressed={status === option.status}
                aria-label={`${capitalize(option.status)}: ${tutor.firstName} ${tutor.lastName}`}
                onClick={() => mark(tutor._id, option.status)}
                className={clsx(
                  'h-[58px] w-[58px] rounded-[10px] text-base font-bold text-white transition-all hover:-translate-y-0.5 hover:shadow-lg',
                  !status || status === option.status
                    ? option.color
                    : 'bg-gray-300 !text-gray-600 opacity-60 hover:opacity-80',
                  status === option.status && 'ring-4 ring-black/20',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        ),
      },
    };
  });

  const exportSheets = (): ExportSheet[] => [
    {
      sheetName: 'Attendance',
      headers: COLUMNS.map((column) => column.header),
      rows: rows.map((row) => COLUMNS.map((column) => row.values[column.key])),
    },
    {
      sheetName: 'Makeup Attendance',
      headers: ['First Name', 'Last Name', 'Days Missed', 'Makeup'],
      rows: makeupCandidates.map((tutor) => [
        tutor.firstName,
        tutor.lastName,
        tutor.daysMissed,
        makeups[tutor._id] ? 'Makeup' : 'Not Selected',
      ]),
    },
  ];

  const submit = () => {
    const entries: SaveAttendanceInput['entries'] = [
      ...scheduled
        .filter((tutor) => marks[tutor._id])
        .map((tutor) => ({ tutorId: tutor._id, status: marks[tutor._id] })),
      ...chosenMakeups.map((tutor) => {
        const makeup = makeups[tutor._id];
        return {
          tutorId: tutor._id,
          status: 'makeup' as const,
          ...(makeup.future ? { futureMakeup: true, ...(makeup.date ? { futureAbsenceDate: makeup.date } : {}) } : {}),
        };
      }),
    ];
    setError(null);
    startTransition(async () => {
      // On success the action goes to the lead home; otherwise it says what went wrong.
      const result = await saveAttendance({ lunchPeriod: lunch, entries });
      if (result?.message) {
        setError(result.message);
        setConfirming(false);
      } else {
        setUnsaved(false);
      }
    });
  };

  return (
    <div>
      <p className="mb-6 text-center text-lg text-white">
        <span className="font-bold text-tutor-orange">{todayName}</span>, {todayLabel}
      </p>
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <label className="flex items-center gap-2 font-medium text-white">
          Lunch Period:
          <select
            value={lunch}
            onChange={(event) => changeLunch(Number(event.target.value) as LunchPeriod)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-800"
          >
            {LUNCH_PERIODS.map((period) => (
              <option key={period} value={period}>
                Period {period}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => exportToTextFile('attendance-export', exportSheets())}
            className="rounded-lg bg-tutor-sky px-4 py-2 font-medium text-white hover:bg-blue-800"
          >
            📥 Export to Text File
          </button>
          <button
            type="button"
            onClick={() =>
              exportToSpreadsheet('attendance-export', exportSheets()).catch(() =>
                setError('Unable to export the spreadsheet right now. Please try again.'),
              )
            }
            className="rounded-lg bg-tutor-green px-4 py-2 font-medium text-white hover:bg-green-800"
          >
            📊 Export to Spreadsheet
          </button>
        </div>
      </div>

      <DataTable
        columns={COLUMNS}
        rows={rows}
        emptyMessage={`No tutors are scheduled for Period ${lunch} on ${todayName}.`}
      />

      <h2 className="mb-4 mt-10 text-center text-3xl font-bold text-white">Makeup Attendance</h2>
      <MakeupTable
        tutors={makeupCandidates}
        makeups={makeups}
        search={search}
        onSearch={setSearch}
        onToggle={(tutorId) => setMakeup(tutorId, makeups[tutorId] ? null : { future: false, date: '' })}
        onFuture={setMakeup}
      />

      <p role="status" className="mt-6 min-h-6 text-center text-white">
        {hint}
      </p>
      {error && <p className="mt-2 rounded-lg bg-red-100 px-4 py-3 text-center text-red-700">{error}</p>}
      <div className="mt-4 flex justify-center">
        <button
          type="button"
          disabled={!canSubmit || isPending}
          onClick={() => setConfirming(true)}
          className="rounded-lg bg-tutor-orange px-10 py-3 text-lg font-bold text-white shadow-lg transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-gray-400"
        >
          Submit
        </button>
      </div>
      <ConfirmDialog
        open={confirming}
        message="Are you sure you want to submit?"
        busy={isPending}
        onConfirm={submit}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}
