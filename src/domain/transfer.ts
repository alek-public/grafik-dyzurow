import { newId } from './defaults';
import { isValidTime } from './time';
import type { ShiftTemplate } from './types';

/**
 * A file of shift definitions for moving them to another device (each browser or Home Screen
 * app keeps its own storage). Only templates travel: no schedule, nothing for the calendar.
 */
export const TRANSFER_FORMAT = 'grafik-zmian/shifts';
export const TRANSFER_VERSION = 1;
export const TRANSFER_MIME = 'application/json';

export interface TransferFile {
  format: typeof TRANSFER_FORMAT;
  version: number;
  savedAt: string;
  shifts: ShiftTemplate[];
}

export type TransferErrorCode =
  | 'notShiftsFile'
  | 'notScheduleFile'
  | 'scheduleFile'
  | 'shiftsFile'
  | 'calendarFile'
  | 'newerVersion'
  | 'damaged'
  | 'empty';

/** The schedule file's format id, so each loader can say "that's the other kind of file". */
export const SCHEDULE_FORMAT = 'grafik-zmian/schedule';

export class TransferError extends Error {
  constructor(readonly code: TransferErrorCode) {
    super(code);
  }
}

export function serializeTemplates(templates: ShiftTemplate[], now = new Date()): string {
  const file: TransferFile = {
    format: TRANSFER_FORMAT,
    version: TRANSFER_VERSION,
    savedAt: now.toISOString(),
    shifts: templates.map(({ id, name, code, color, start, end, reminderMinutes, location }) => ({
      id,
      name,
      code,
      color,
      start,
      end,
      reminderMinutes,
      location,
    })),
  };
  return JSON.stringify(file, null, 2) + '\n';
}

/** A file format version: a whole number from 1 up. */
export function isValidVersion(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1;
}

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseTemplate(value: unknown): ShiftTemplate | null {
  if (!isObject(value)) return null;
  const { id, name, code, color, start, end, reminderMinutes, location } = value;
  if (typeof name !== 'string' || !name.trim()) return null;
  if (typeof code !== 'string' || !code.trim() || code.trim().length > 3) return null;
  if (typeof color !== 'string' || !/^#[0-9a-f]{6}$/i.test(color)) return null;
  if (typeof start !== 'string' || !isValidTime(start)) return null;
  if (typeof end !== 'string' || !isValidTime(end)) return null;
  if (
    reminderMinutes != null &&
    !(typeof reminderMinutes === 'number' && Number.isInteger(reminderMinutes) && reminderMinutes >= 0)
  ) {
    return null;
  }
  if (location != null && typeof location !== 'string') return null;
  return {
    id: typeof id === 'string' && id ? id : newId(),
    name: name.trim(),
    code: code.trim(),
    color,
    start,
    end,
    reminderMinutes: reminderMinutes ?? null,
    location: location ?? '',
  };
}

/** Reads a shifts file. Throws TransferError when the text is not a usable one. */
export function parseTransfer(text: string): ShiftTemplate[] {
  if (/^\s*BEGIN:VCALENDAR/i.test(text)) throw new TransferError('calendarFile');
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new TransferError('notShiftsFile');
  }
  if (isObject(data) && data.format === SCHEDULE_FORMAT) throw new TransferError('scheduleFile');
  if (!isObject(data) || data.format !== TRANSFER_FORMAT) throw new TransferError('notShiftsFile');
  if (!isValidVersion(data.version)) throw new TransferError('damaged');
  if (data.version > TRANSFER_VERSION) throw new TransferError('newerVersion');
  if (!Array.isArray(data.shifts)) throw new TransferError('damaged');
  const templates = data.shifts.map(parseTemplate);
  if (templates.some((t) => t === null)) throw new TransferError('damaged');
  const valid = templates as ShiftTemplate[];
  const codes = new Set(valid.map((t) => t.code.toUpperCase()));
  if (codes.size !== valid.length) throw new TransferError('damaged');
  if (valid.length === 0) throw new TransferError('empty');
  return valid;
}

export interface ImportPlan {
  /** The template list after the import. */
  templates: ShiftTemplate[];
  added: ShiftTemplate[];
  /** Existing templates replaced by the file's version (each keeps its own id). */
  updated: { before: ShiftTemplate; after: ShiftTemplate }[];
  unchanged: ShiftTemplate[];
  /** Existing templates the file doesn't have. Kept unless the user chooses to delete them. */
  missing: ShiftTemplate[];
}

function sameContent(a: ShiftTemplate, b: ShiftTemplate): boolean {
  return (
    a.name === b.name &&
    a.code === b.code &&
    a.color === b.color &&
    a.start === b.start &&
    a.end === b.end &&
    a.reminderMinutes === b.reminderMinutes &&
    a.location === b.location
  );
}

/** An id not in `used`: the given one, or it with the first free numeric suffix. Deterministic,
 * so the preview and the reducer agree. */
export function freeId(id: string, used: Set<string>): string {
  if (!used.has(id)) return id;
  let n = 2;
  while (used.has(`${id}-${n}`)) n++;
  return `${id}-${n}`;
}

/**
 * Merges imported templates into the existing ones without removing any. A shift in the file
 * replaces the existing one with the same code (codes are unique and what the user sees), or
 * failing that the one with the same id (the same shift, renamed since). Existing templates keep
 * their ids, so planned days stay attached. Everything else is added. Templates missing from the
 * file are reported in `missing`; removing them is the caller's choice.
 */
export function planImport(existing: ShiftTemplate[], incoming: ShiftTemplate[]): ImportPlan {
  const target = new Map<ShiftTemplate, ShiftTemplate>();
  const claimed = new Set<string>();

  for (const t of incoming) {
    const match = existing.find((e) => !claimed.has(e.id) && e.code.toUpperCase() === t.code.toUpperCase());
    if (match) {
      target.set(t, match);
      claimed.add(match.id);
    }
  }
  for (const t of incoming) {
    if (target.has(t)) continue;
    const match = existing.find((e) => !claimed.has(e.id) && e.id === t.id);
    if (match) {
      target.set(t, match);
      claimed.add(match.id);
    }
  }

  const replacements = new Map<string, ShiftTemplate>();
  const plan: ImportPlan = { templates: [], added: [], updated: [], unchanged: [], missing: [] };
  const usedIds = new Set(existing.map((e) => e.id));

  for (const t of incoming) {
    const before = target.get(t);
    if (!before) {
      const id = freeId(t.id, usedIds);
      usedIds.add(id);
      plan.added.push({ ...t, id });
      continue;
    }
    const after = { ...t, id: before.id };
    if (sameContent(before, after)) {
      plan.unchanged.push(before);
    } else {
      plan.updated.push({ before, after });
      replacements.set(before.id, after);
    }
  }

  plan.templates = [...existing.map((e) => replacements.get(e.id) ?? e), ...plan.added];
  plan.missing = existing.filter((e) => !claimed.has(e.id));
  return plan;
}
