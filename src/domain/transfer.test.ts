import { describe, expect, it } from 'vitest';
import { reducer } from '../state';
import type { AppData, ShiftTemplate } from './types';
import { parseTransfer, planImport, serializeTemplates, TransferError } from './transfer';

const day: ShiftTemplate = {
  id: 'a1', name: 'Day', code: 'D', color: '#f59e0b', start: '07:00', end: '15:00', reminderMinutes: null, location: '',
};
const night: ShiftTemplate = {
  id: 'a2', name: 'Night', code: 'N', color: '#6366f1', start: '23:00', end: '07:00', reminderMinutes: 60, location: 'Ward 3',
};

function errorCode(text: string): string | undefined {
  try {
    parseTransfer(text);
  } catch (err) {
    return err instanceof TransferError ? err.code : 'other';
  }
  return undefined;
}

describe('shifts file', () => {
  it('round-trips templates', () => {
    expect(parseTransfer(serializeTemplates([day, night]))).toEqual([day, night]);
  });

  it('rejects other files with a specific reason', () => {
    expect(errorCode('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe('calendarFile');
    expect(errorCode('not json')).toBe('notShiftsFile');
    expect(errorCode('{"hello":1}')).toBe('notShiftsFile');
    expect(errorCode('{"format":"grafik-zmian/shifts","version":99,"shifts":[]}')).toBe('newerVersion');
    expect(errorCode('{"format":"grafik-zmian/shifts","version":1,"shifts":[]}')).toBe('empty');
    const bad = JSON.parse(serializeTemplates([day]));
    bad.shifts[0].start = '25:00';
    expect(errorCode(JSON.stringify(bad))).toBe('damaged');
    expect(errorCode(serializeTemplates([day, { ...night, code: 'd' }]))).toBe('damaged');
  });
});

describe('planImport', () => {
  it('replaces same-code shifts, keeps local ids, adds the rest and deletes nothing', () => {
    const local: ShiftTemplate[] = [
      { ...day, id: 'local-d', start: '06:00' },
      { ...night, id: 'local-x', code: 'X', name: 'Extra' },
    ];
    const plan = planImport(local, [day, night]);
    expect(plan.updated.map((u) => u.after)).toEqual([{ ...day, id: 'local-d' }]);
    expect(plan.added).toEqual([night]);
    expect(plan.templates.map((t) => t.id)).toEqual(['local-d', 'local-x', 'a2']);
    expect(plan.missing.map((t) => t.id)).toEqual(['local-x']);
  });

  it('deletes shifts missing from the file, with their days, only when asked', () => {
    const extra: ShiftTemplate = { ...night, id: 'local-x', code: 'X', name: 'Extra' };
    let s: AppData = { version: 1, templates: [day, extra], assignments: [], pendingExport: null };
    s = reducer(s, { type: 'assignment/toggle', date: '2026-12-11', templateId: 'local-x' });
    s = reducer(s, { type: 'assignment/toggle', date: '2026-12-12', templateId: 'a1' });
    const kept = reducer(s, { type: 'template/import', templates: [day, night], removeMissing: false });
    expect(kept.templates.map((t) => t.code)).toEqual(['D', 'X', 'N']);
    const exact = reducer(s, { type: 'template/import', templates: [day, night], removeMissing: true });
    expect(exact.templates.map((t) => t.code)).toEqual(['D', 'N']);
    expect(exact.assignments.map((a) => a.templateId)).toEqual(['a1']);
  });

  it('matches a renamed code by id', () => {
    const plan = planImport([day], [{ ...day, code: 'DD' }]);
    expect(plan.added).toEqual([]);
    expect(plan.templates).toEqual([{ ...day, code: 'DD' }]);
  });

  it('reports identical shifts as unchanged', () => {
    const plan = planImport([day, night], [day, night]);
    expect(plan.unchanged).toHaveLength(2);
    expect(plan.added.length + plan.updated.length).toBe(0);
  });

  it('gives an added shift a new id when its id is taken by another code', () => {
    // a1 is matched by code to the local D; the file's other shift reuses id a1.
    const plan = planImport([day], [{ ...day }, { ...night, id: 'a1' }]);
    expect(plan.added.map((t) => t.id)).toEqual(['a1-2']);
    // Deterministic, so the preview and the reducer agree.
    expect(planImport([day], [{ ...day }, { ...night, id: 'a1' }]).added[0].id).toBe('a1-2');
  });

  it('keeps planned days attached through the reducer', () => {
    let s: AppData = { version: 1, templates: [{ ...day, id: 'local-d' }], assignments: [], pendingExport: null };
    s = reducer(s, { type: 'assignment/toggle', date: '2026-12-11', templateId: 'local-d' });
    s = reducer(s, { type: 'template/import', templates: [{ ...day, start: '06:00' }, night], removeMissing: false });
    expect(s.templates.map((t) => t.id)).toEqual(['local-d', 'a2']);
    expect(s.templates[0].start).toBe('06:00');
    expect(s.assignments).toHaveLength(1);
  });
});
