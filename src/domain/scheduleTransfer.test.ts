import { describe, expect, it } from 'vitest';
import { reducer } from '../state';
import { assignmentToEvent, eventSignature } from './events';
import { parseSchedule, planScheduleImport, serializeSchedule } from './scheduleTransfer';
import { serializeTemplates, TransferError, parseTransfer } from './transfer';
import type { AppData, Assignment, ShiftTemplate } from './types';

const day: ShiftTemplate = {
  id: 'a1', name: 'Day', code: 'D', color: '#f59e0b', start: '07:00', end: '15:00', reminderMinutes: null, location: '',
};
const night: ShiftTemplate = {
  id: 'a2', name: 'Night', code: 'N', color: '#6366f1', start: '23:00', end: '07:00', reminderMinutes: 60, location: '',
};

function a(date: string, templateId: string, exportedAt: string | null = null): Assignment {
  return { id: `${date}_${templateId}`, date, templateId, exportedAt, exportedSignature: exportedAt ? 'sig' : null };
}

function errorCode(read: () => unknown): string | undefined {
  try {
    read();
  } catch (err) {
    return err instanceof TransferError ? err.code : 'other';
  }
  return undefined;
}

describe('schedule file', () => {
  it('round-trips days by shift code, with only the shifts it uses', () => {
    const text = serializeSchedule([day, night], [a('2026-12-02', 'a1'), a('2026-12-01', 'a1', '2026-11-30T10:00:00Z')]);
    const data = parseSchedule(text);
    expect(data.shifts).toEqual([day]);
    expect(data.days).toEqual([
      { date: '2026-12-01', shift: 'D', exportedAt: '2026-11-30T10:00:00Z', exportedSignature: 'sig', uid: '2026-12-01_a1' },
      { date: '2026-12-02', shift: 'D', exportedAt: null, exportedSignature: null, uid: '2026-12-02_a1' },
    ]);
  });

  it('tells the two kinds of file apart', () => {
    expect(errorCode(() => parseSchedule(serializeTemplates([day])))).toBe('shiftsFile');
    expect(errorCode(() => parseTransfer(serializeSchedule([day], [a('2026-12-01', 'a1')])))).toBe('scheduleFile');
    expect(errorCode(() => parseSchedule('BEGIN:VCALENDAR\r\n'))).toBe('calendarFile');
    expect(errorCode(() => parseSchedule('{}'))).toBe('notScheduleFile');
  });

  it('rejects bad days', () => {
    const base = { format: 'grafik-zmian/schedule', version: 1, savedAt: '', shifts: [day] };
    const withDays = (days: unknown[]) => () => parseSchedule(JSON.stringify({ ...base, days }));
    expect(errorCode(withDays([{ date: '2026-02-30', shift: 'D' }]))).toBe('damaged');
    expect(errorCode(withDays([{ date: '2026-12-01', shift: 'X' }]))).toBe('damaged');
    expect(errorCode(withDays([{ date: '2026-12-01', shift: 'D' }, { date: '2026-12-01', shift: 'd' }]))).toBe('damaged');
    expect(errorCode(withDays([]))).toBe('empty');
    expect(errorCode(() => parseSchedule(JSON.stringify({ ...base, version: 2, days: [] })))).toBe('newerVersion');
    expect(errorCode(() => parseSchedule(JSON.stringify({ ...base, version: 0, days: [] })))).toBe('damaged');
    expect(errorCode(() => parseSchedule(JSON.stringify({ ...base, version: 1.5, days: [] })))).toBe('damaged');
    expect(errorCode(withDays([{ date: '2026-12-01', shift: 'D', uid: 'x\r\nBEGIN:VEVENT' }]))).toBe('damaged');
  });
});

describe('planScheduleImport', () => {
  // This device calls its day shift "x1"; the file's day shift has id a1. Code D links them.
  const localDay = { ...day, id: 'x1' };

  it('makes each file date match the file and keeps other dates', () => {
    const local = [a('2026-12-01', 'x1'), a('2026-12-02', 'x1'), a('2026-12-09', 'x1')];
    const file = parseSchedule(
      serializeSchedule([day, night], [a('2026-12-01', 'a1'), a('2026-12-02', 'a2'), a('2026-12-03', 'a2')]),
    );
    const plan = planScheduleImport([localDay], local, file);

    expect(plan.addedTemplates.map((t) => [t.code, t.id])).toEqual([['N', 'a2']]);
    expect(plan.unchangedDates).toEqual(['2026-12-01']);
    expect(plan.changedDates).toEqual(['2026-12-02']);
    expect(plan.addedDates).toEqual(['2026-12-03']);
    expect(plan.replaced.map((x) => x.id)).toEqual(['2026-12-02_x1']);
    expect(plan.missingDates).toEqual(['2026-12-09']);
    expect(plan.assignments.map((x) => x.id).sort()).toEqual(
      ['2026-12-01_x1', '2026-12-02_a2', '2026-12-03_a2', '2026-12-09_x1'].sort(),
    );
  });

  it('uses this device’s shift for a code and reports different details', () => {
    const file = parseSchedule(serializeSchedule([{ ...day, start: '07:30' }], [a('2026-12-01', 'a1')]));
    const plan = planScheduleImport([localDay], [], file);
    expect(plan.templates).toEqual([localDay]);
    expect(plan.differing.map((d) => d.local.id)).toEqual(['x1']);
    expect(plan.assignments[0].templateId).toBe('x1');
  });

  it('keeps the newer calendar stamp from either device', () => {
    const local = [a('2026-12-01', 'x1', '2026-12-05T00:00:00Z'), a('2026-12-02', 'x1')];
    const file = parseSchedule(
      serializeSchedule([day], [a('2026-12-01', 'a1'), a('2026-12-02', 'a1', '2026-12-06T00:00:00Z')]),
    );
    const plan = planScheduleImport([localDay], local, file);
    const byDate = new Map(plan.assignments.map((x) => [x.date, x.exportedAt]));
    expect(byDate.get('2026-12-01')).toBe('2026-12-05T00:00:00Z');
    expect(byDate.get('2026-12-02')).toBe('2026-12-06T00:00:00Z');
    expect(plan.stampsUpdated).toBe(1);
  });

  it('the reducer clears dates missing from the file only when asked', () => {
    const state: AppData = {
      version: 1,
      templates: [localDay],
      assignments: [a('2026-12-01', 'x1'), a('2026-12-09', 'x1')],
      pendingExport: null,
    };
    const file = parseSchedule(serializeSchedule([day], [a('2026-12-01', 'a1')]));
    const keep = reducer(state, { type: 'schedule/import', file, removeMissing: false });
    const exact = reducer(state, { type: 'schedule/import', file, removeMissing: true });
    expect(keep.assignments.map((x) => x.date).sort()).toEqual(['2026-12-01', '2026-12-09']);
    expect(exact.assignments.map((x) => x.date)).toEqual(['2026-12-01']);
  });

  it('adds only the shifts some day uses', () => {
    const base = { format: 'grafik-zmian/schedule', version: 1, savedAt: '', shifts: [day, night] };
    const file = parseSchedule(JSON.stringify({ ...base, days: [{ date: '2026-12-01', shift: 'D' }] }));
    expect(planScheduleImport([], [], file).addedTemplates.map((t) => t.code)).toEqual(['D']);
  });

  it('keeps the calendar UID the other device gave the event', () => {
    const exported = { ...a('2026-12-01', 'a1', '2026-12-05T00:00:00Z'), exportedSignature: eventSignature(day) };
    const file = parseSchedule(serializeSchedule([day], [exported]));
    const [moved] = planScheduleImport([localDay], [], file).assignments;
    expect(moved.id).toBe('2026-12-01_x1');
    expect(assignmentToEvent(moved, localDay).uid).toBe('2026-12-01_a1@grafik-zmian');

    // Moved back again, it keeps the same UID.
    const back = parseSchedule(serializeSchedule([localDay], [moved]));
    const [home] = planScheduleImport([day], [], back).assignments;
    expect(home.calendarUid).toBeUndefined();
    expect(assignmentToEvent(home, day).uid).toBe('2026-12-01_a1@grafik-zmian');
  });

  it('counts days that will turn out of date because the shift differs here', () => {
    const exported = { ...a('2026-12-01', 'a1', '2026-12-05T00:00:00Z'), exportedSignature: eventSignature(day) };
    const file = parseSchedule(serializeSchedule([day], [exported]));
    expect(planScheduleImport([localDay], [], file).becomeStale).toBe(0);
    expect(planScheduleImport([{ ...localDay, start: '07:30' }], [], file).becomeStale).toBe(1);
  });
});
