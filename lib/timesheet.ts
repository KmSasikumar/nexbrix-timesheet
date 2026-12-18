export type TimesheetEntry = {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM (24h)
  endTime: string; // HH:MM (24h)
  breakMinutes: number;
  note?: string;
  hours: number;
  status: 'Submitted';
};

export type EntryInput = {
  date: string;
  startTime: string;
  endTime: string;
  breakMinutes: string;
  note?: string;
};

/** Parse "HH:MM" (24-hour) into minutes since midnight, or null if invalid. */
export function parseTimeToMinutes(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** True for a real calendar date in YYYY-MM-DD form (rejects e.g. 2026-02-30). */
export function isValidDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const [, y, m, d] = match;
  const date = new Date(Number(y), Number(m) - 1, Number(d));
  return (
    date.getFullYear() === Number(y) &&
    date.getMonth() === Number(m) - 1 &&
    date.getDate() === Number(d)
  );
}

/**
 * Validate the form and compute paid hours.
 * Returns either a list of human-readable errors or the computed hours.
 */
export function validateEntry(
  input: EntryInput,
): { ok: false; errors: string[] } | { ok: true; errors: []; hours: number; breakMinutes: number } {
  const errors: string[] = [];

  if (!input.date.trim()) errors.push('Date is required.');
  else if (!isValidDate(input.date)) errors.push('Date must be a real date in YYYY-MM-DD format.');

  const start = parseTimeToMinutes(input.startTime);
  const end = parseTimeToMinutes(input.endTime);
  if (!input.startTime.trim()) errors.push('Start time is required.');
  else if (start === null) errors.push('Start time must be HH:MM in 24-hour format (e.g. 09:00).');
  if (!input.endTime.trim()) errors.push('End time is required.');
  else if (end === null) errors.push('End time must be HH:MM in 24-hour format (e.g. 17:30).');

  const breakRaw = input.breakMinutes.trim();
  const breakMinutes = breakRaw === '' ? 0 : Number(breakRaw);
  if (breakRaw !== '' && (!Number.isInteger(breakMinutes) || breakMinutes < 0)) {
    errors.push('Unpaid break must be a whole number of minutes (0 or more).');
  }

  if (errors.length > 0 || start === null || end === null) return { ok: false, errors };

  if (end <= start) {
    return { ok: false, errors: ['End time must be after start time. Overnight shifts are not supported.'] };
  }
  const workedMinutes = end - start - breakMinutes;
  if (workedMinutes <= 0) {
    return { ok: false, errors: ['Unpaid break is longer than the shift, so total hours would be zero or less.'] };
  }
  return { ok: true, errors: [], hours: Math.round((workedMinutes / 60) * 100) / 100, breakMinutes };
}

/** Monday (YYYY-MM-DD) of the week containing the given YYYY-MM-DD date. */
export function weekStart(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const day = date.getDay(); // 0 = Sunday
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Total hours of entries falling in the same Mon-Sun week as `referenceDate`. */
export function weeklyTotal(entries: TimesheetEntry[], referenceDate: string): number {
  const start = weekStart(referenceDate);
  const total = entries
    .filter((e) => weekStart(e.date) === start)
    .reduce((sum, e) => sum + e.hours, 0);
  return Math.round(total * 100) / 100;
}

export function formatHours(hours: number): string {
  return `${hours.toFixed(2)} hrs`;
}
