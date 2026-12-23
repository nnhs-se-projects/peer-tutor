// Attendance statuses and how much each one counts toward a tutor's days missed.
// No server code here, so client components can import it too.

export const ATTENDANCE_STATUSES = ['present', 'tardy', 'absent', 'makeup'] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

// Days missed = the sum of these over a tutor's entries since the semester start. A makeup
// (including one done ahead of a planned absence) takes a day away.
export const STATUS_WEIGHTS: Record<AttendanceStatus, number> = {
  present: 0,
  tardy: 0.5,
  absent: 1,
  makeup: -1,
};

export function isAttendanceStatus(value: unknown): value is AttendanceStatus {
  return (ATTENDANCE_STATUSES as readonly unknown[]).includes(value);
}

export function statusWeight(status: string): number {
  return isAttendanceStatus(status) ? STATUS_WEIGHTS[status] : 0;
}
