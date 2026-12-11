import type { DateKey, TimeOfDay } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

export function toDateKey(year: number, month0: number, day: number): DateKey {
  // Normalise through Date so day overflow (e.g. day 32) rolls into the next month.
  const d = new Date(year, month0, day);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseDateKey(key: DateKey): { year: number; month0: number; day: number } {
  const [y, m, d] = key.split('-').map(Number);
  return { year: y, month0: m - 1, day: d };
}

export function todayKey(now = new Date()): DateKey {
  return toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

/** "YYYY-MM" for a month, used to group assignments and name files. */
export function monthKey(year: number, month0: number): string {
  return `${year}-${pad(month0 + 1)}`;
}

export function isValidTime(value: string): value is TimeOfDay {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function timeToMinutes(time: TimeOfDay): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/** Nominal length of a template in minutes (ignores DST). End <= start means next day. */
export function nominalDurationMinutes(start: TimeOfDay, end: TimeOfDay): number {
  const diff = timeToMinutes(end) - timeToMinutes(start);
  return diff > 0 ? diff : diff + 24 * 60;
}

export function endsNextDay(start: TimeOfDay, end: TimeOfDay): boolean {
  return timeToMinutes(end) <= timeToMinutes(start);
}

/**
 * Real start and end instants of a shift on a given day, in the device's time zone.
 * Built from wall-clock times, so on DST-change nights the real length differs from nominal.
 */
export function shiftInterval(date: DateKey, start: TimeOfDay, end: TimeOfDay): { start: Date; end: Date } {
  const { year, month0, day } = parseDateKey(date);
  const s = timeToMinutes(start);
  const e = timeToMinutes(end);
  const endDay = endsNextDay(start, end) ? day + 1 : day;
  return {
    start: new Date(year, month0, day, Math.floor(s / 60), s % 60),
    end: new Date(year, month0, endDay, Math.floor(e / 60), e % 60),
  };
}

export interface MonthCell {
  key: DateKey;
  day: number;
  /** 0 = Monday … 6 = Sunday */
  weekday: number;
}

/** Weeks of a month, Monday first; null pads days outside the month. */
export function monthWeeks(year: number, month0: number): (MonthCell | null)[][] {
  const daysInMonth = new Date(year, month0 + 1, 0).getDate();
  const offset = (new Date(year, month0, 1).getDay() + 6) % 7;
  const cells: (MonthCell | null)[] = Array.from({ length: offset }, () => null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({ key: toDateKey(year, month0, day), day, weekday: (offset + day - 1) % 7 });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (MonthCell | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
