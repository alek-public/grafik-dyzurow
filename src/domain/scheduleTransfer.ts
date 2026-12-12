import { assignmentId, eventSignature, isStale } from './events';
import { freeId, isObject, isValidVersion, parseTemplate, SCHEDULE_FORMAT, TransferError } from './transfer';
import type { Assignment, DateKey, ShiftTemplate } from './types';

/**
 * A file of planned days for moving the schedule to another device. Days name their shift by
 * code (what the user sees; ids differ between devices), and the file carries the definitions
 * of the shifts it uses so a device that lacks one can add it.
 */
export { SCHEDULE_FORMAT };
export const SCHEDULE_VERSION = 1;

export interface ScheduleDay {
  date: DateKey;
  /** The code of one of the file's shifts. */
  shift: string;
  exportedAt: string | null;
  exportedSignature?: string | null;
  /** The calendar UID base this day's event got (see Assignment.calendarUid). */
  uid?: string;
}

export interface ScheduleFile {
  format: typeof SCHEDULE_FORMAT;
  version: number;
  savedAt: string;
  shifts: ShiftTemplate[];
  days: ScheduleDay[];
}

export interface ScheduleData {
  shifts: ShiftTemplate[];
  days: ScheduleDay[];
}

export function serializeSchedule(
  templates: ShiftTemplate[],
  assignments: Assignment[],
  now = new Date(),
): string {
  const byId = new Map(templates.map((t) => [t.id, t]));
  const days: ScheduleDay[] = [];
  const used = new Set<ShiftTemplate>();
  for (const a of [...assignments].sort((x, y) => x.date.localeCompare(y.date))) {
    const template = byId.get(a.templateId);
    if (!template) continue;
    used.add(template);
    days.push({
      date: a.date,
      shift: template.code,
      exportedAt: a.exportedAt,
      exportedSignature: a.exportedSignature ?? null,
      uid: a.calendarUid ?? a.id,
    });
  }
  const file: ScheduleFile = {
    format: SCHEDULE_FORMAT,
    version: SCHEDULE_VERSION,
    savedAt: now.toISOString(),
    shifts: templates
      .filter((t) => used.has(t))
      .map(({ id, name, code, color, start, end, reminderMinutes, location }) => ({
        id, name, code, color, start, end, reminderMinutes, location,
      })),
    days,
  };
  return JSON.stringify(file, null, 2) + '\n';
}

function isValidDateKey(value: unknown): value is DateKey {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

/** Reads a schedule file. Throws TransferError when the text is not a usable one. */
export function parseSchedule(text: string): ScheduleData {
  if (/^\s*BEGIN:VCALENDAR/i.test(text)) throw new TransferError('calendarFile');
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new TransferError('notScheduleFile');
  }
  if (isObject(data) && data.format === 'grafik-zmian/shifts') throw new TransferError('shiftsFile');
  if (!isObject(data) || data.format !== SCHEDULE_FORMAT) throw new TransferError('notScheduleFile');
  if (!isValidVersion(data.version)) throw new TransferError('damaged');
  if (data.version > SCHEDULE_VERSION) throw new TransferError('newerVersion');
  if (!Array.isArray(data.shifts) || !Array.isArray(data.days)) throw new TransferError('damaged');

  const shifts = data.shifts.map(parseTemplate);
  if (shifts.some((t) => t === null)) throw new TransferError('damaged');
  const valid = shifts as ShiftTemplate[];
  const codes = new Set(valid.map((t) => t.code.toUpperCase()));
  if (codes.size !== valid.length) throw new TransferError('damaged');

  const seen = new Set<string>();
  const days: ScheduleDay[] = [];
  for (const value of data.days) {
    if (!isObject(value)) throw new TransferError('damaged');
    const { date, shift, exportedAt, exportedSignature, uid } = value;
    if (!isValidDateKey(date)) throw new TransferError('damaged');
    if (typeof shift !== 'string' || !codes.has(shift.toUpperCase())) throw new TransferError('damaged');
    if (exportedAt != null && typeof exportedAt !== 'string') throw new TransferError('damaged');
    if (exportedSignature != null && typeof exportedSignature !== 'string') throw new TransferError('damaged');
    // Goes into the .ics unescaped: only the characters our own ids use.
    if (uid != null && !(typeof uid === 'string' && /^[A-Za-z0-9_.:-]{1,200}$/.test(uid))) {
      throw new TransferError('damaged');
    }
    const key = `${date}|${shift.toUpperCase()}`;
    if (seen.has(key)) throw new TransferError('damaged');
    seen.add(key);
    days.push({
      date,
      shift,
      exportedAt: exportedAt ?? null,
      exportedSignature: exportedSignature ?? null,
      ...(uid != null && { uid }),
    });
  }
  if (days.length === 0) throw new TransferError('empty');
  return { shifts: valid, days };
}

export interface ScheduleImportPlan {
  /** The template list after the import: existing ones untouched, plus any the device lacked. */
  templates: ShiftTemplate[];
  addedTemplates: ShiftTemplate[];
  /** Shifts with the same code but different calendar details here; days use this device's. */
  differing: { local: ShiftTemplate; file: ShiftTemplate }[];
  /** Dates in the file, by what happens to this device's schedule on that date. */
  addedDates: DateKey[];
  changedDates: DateKey[];
  unchangedDates: DateKey[];
  /** This device's days on the file's dates that the file replaces with something else. */
  replaced: Assignment[];
  /** Dates planned only on this device, and their days. Kept unless the user chooses otherwise. */
  missingDates: DateKey[];
  missing: Assignment[];
  /** Days on both devices whose "in the calendar" stamp the file updates. */
  stampsUpdated: number;
  /**
   * Days that will show as out of date (!) and didn't before: in the calendar with a shift's
   * version that differs from this device's (see `differing`).
   */
  becomeStale: number;
  /** The schedule after the import, keeping the missing days. */
  assignments: Assignment[];
}

/**
 * The newer of two "in the calendar" stamps: the calendar is shared, so either device counts.
 * The event UID goes with the stamp, as it names the event that stamp stands for.
 */
function mergeExport(local: Assignment | undefined, incoming: Assignment): Assignment {
  if (!local?.exportedAt) return incoming;
  if (!incoming.exportedAt || local.exportedAt >= incoming.exportedAt) {
    const { calendarUid: _, ...rest } = incoming;
    return {
      ...rest,
      exportedAt: local.exportedAt,
      exportedSignature: local.exportedSignature ?? null,
      ...(local.calendarUid && { calendarUid: local.calendarUid }),
    };
  }
  return incoming;
}

/**
 * Merges a schedule file into this device's. Each date in the file ends up exactly as in the
 * file; dates the file doesn't mention stay as they are (`missing`), unless the caller removes
 * them. Shifts are matched by code and never changed here: that's the shift list's job.
 */
export function planScheduleImport(
  templates: ShiftTemplate[],
  assignments: Assignment[],
  file: ScheduleData,
): ScheduleImportPlan {
  const usedIds = new Set(templates.map((t) => t.id));
  const byCode = new Map(templates.map((t) => [t.code.toUpperCase(), t]));
  const addedTemplates: ShiftTemplate[] = [];
  const differing: ScheduleImportPlan['differing'] = [];
  const localFor = new Map<string, ShiftTemplate>();

  // Only shifts some day uses: the file shouldn't add anything else to the shift list.
  const usedCodes = new Set(file.days.map((d) => d.shift.toUpperCase()));
  for (const shift of file.shifts) {
    const code = shift.code.toUpperCase();
    if (!usedCodes.has(code)) continue;
    const local = byCode.get(code);
    if (local) {
      if (eventSignature(local) !== eventSignature(shift)) differing.push({ local, file: shift });
      localFor.set(code, local);
    } else {
      const id = freeId(shift.id, usedIds);
      usedIds.add(id);
      const added = { ...shift, id };
      addedTemplates.push(added);
      localFor.set(code, added);
    }
  }

  const localById = new Map(assignments.map((a) => [a.id, a]));
  const incomingByDate = new Map<DateKey, Assignment[]>();
  for (const day of file.days) {
    const template = localFor.get(day.shift.toUpperCase())!;
    const id = assignmentId(day.date, template.id);
    const incoming = mergeExport(localById.get(id), {
      id,
      date: day.date,
      templateId: template.id,
      exportedAt: day.exportedAt,
      exportedSignature: day.exportedSignature ?? null,
      ...(day.uid && day.uid !== id && { calendarUid: day.uid }),
    });
    incomingByDate.set(day.date, [...(incomingByDate.get(day.date) ?? []), incoming]);
  }

  const localByDate = new Map<DateKey, Assignment[]>();
  for (const a of assignments) localByDate.set(a.date, [...(localByDate.get(a.date) ?? []), a]);

  const plan: ScheduleImportPlan = {
    templates: [...templates, ...addedTemplates],
    addedTemplates,
    differing,
    addedDates: [],
    changedDates: [],
    unchangedDates: [],
    replaced: [],
    missingDates: [],
    missing: [],
    stampsUpdated: 0,
    becomeStale: 0,
    assignments: [],
  };

  for (const [date, incoming] of [...incomingByDate].sort(([a], [b]) => a.localeCompare(b))) {
    const local = localByDate.get(date) ?? [];
    const incomingIds = new Set(incoming.map((a) => a.id));
    const sameSet = local.length === incoming.length && local.every((a) => incomingIds.has(a.id));
    if (local.length === 0) plan.addedDates.push(date);
    else if (sameSet) plan.unchangedDates.push(date);
    else plan.changedDates.push(date);
    plan.replaced.push(...local.filter((a) => !incomingIds.has(a.id)));
  }

  for (const a of assignments) {
    if (incomingByDate.has(a.date)) continue;
    plan.missing.push(a);
    if (!plan.missingDates.includes(a.date)) plan.missingDates.push(a.date);
  }
  plan.missingDates.sort();

  const templateById = new Map(plan.templates.map((t) => [t.id, t]));
  for (const a of [...incomingByDate.values()].flat()) {
    const local = localById.get(a.id);
    if (local && local.exportedAt !== a.exportedAt) plan.stampsUpdated++;
    const template = templateById.get(a.templateId)!;
    if (isStale(a, template) && !(local && isStale(local, template))) plan.becomeStale++;
  }

  plan.assignments = [...plan.missing, ...[...incomingByDate.values()].flat()];
  return plan;
}
