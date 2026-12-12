import { describe, expect, it } from 'vitest';
import type { AppData } from './domain/types';
import { isStale } from './domain/events';
import { reducer } from './state';

const base: AppData = {
  version: 1,
  templates: [
    { id: 't1', name: 'Day', code: 'D', color: '#f59e0b', start: '07:00', end: '15:00', reminderMinutes: null, location: '' },
  ],
  assignments: [],
  pendingExport: null,
};

describe('reducer', () => {
  it('toggles a shift on a day', () => {
    const added = reducer(base, { type: 'assignment/toggle', date: '2026-12-11', templateId: 't1' });
    expect(added.assignments).toEqual([{ id: '2026-12-11_t1', date: '2026-12-11', templateId: 't1', exportedAt: null }]);
    const removed = reducer(added, { type: 'assignment/toggle', date: '2026-12-11', templateId: 't1' });
    expect(removed.assignments).toEqual([]);
  });

  it('marks only the pending shifts as exported on confirmation', () => {
    let s = reducer(base, { type: 'assignment/toggle', date: '2026-12-11', templateId: 't1' });
    s = reducer(s, { type: 'assignment/toggle', date: '2026-12-12', templateId: 't1' });
    s = reducer(s, { type: 'export/start', assignmentIds: ['2026-12-11_t1'] });
    s = reducer(s, { type: 'export/confirm' });
    expect(s.pendingExport).toBeNull();
    expect(s.assignments.find((a) => a.id === '2026-12-11_t1')!.exportedAt).not.toBeNull();
    expect(s.assignments.find((a) => a.id === '2026-12-12_t1')!.exportedAt).toBeNull();
  });

  it('removes a deleted template’s assignments', () => {
    const s = reducer(
      reducer(base, { type: 'assignment/toggle', date: '2026-12-11', templateId: 't1' }),
      { type: 'template/delete', id: 't1' },
    );
    expect(s.templates).toEqual([]);
    expect(s.assignments).toEqual([]);
  });

  it('keeps an unconfirmed export when another one starts', () => {
    let s = reducer(base, { type: 'assignment/toggle', date: '2026-12-11', templateId: 't1' });
    s = reducer(s, { type: 'assignment/toggle', date: '2027-01-05', templateId: 't1' });
    s = reducer(s, { type: 'export/start', assignmentIds: ['2026-12-11_t1'] });
    s = reducer(s, { type: 'export/start', assignmentIds: ['2027-01-05_t1', '2026-12-11_t1'] });
    expect(s.pendingExport!.assignmentIds.sort()).toEqual(['2026-12-11_t1', '2027-01-05_t1']);
    s = reducer(s, { type: 'export/confirm' });
    expect(s.assignments.every((a) => a.exportedAt)).toBe(true);
  });

  it('flags exported shifts as stale after the template changes', () => {
    let s = reducer(base, { type: 'assignment/toggle', date: '2026-12-11', templateId: 't1' });
    s = reducer(s, { type: 'export/start', assignmentIds: ['2026-12-11_t1'] });
    s = reducer(s, { type: 'export/confirm' });
    expect(isStale(s.assignments[0], s.templates[0])).toBe(false);
    s = reducer(s, { type: 'template/save', template: { ...s.templates[0], reminderMinutes: 30 } });
    expect(isStale(s.assignments[0], s.templates[0])).toBe(true);
  });

  it('does not flag older exports that have no signature', () => {
    expect(isStale({ id: 'x', date: '2026-12-11', templateId: 't1', exportedAt: '2026-12-01T00:00:00Z' }, base.templates[0])).toBe(false);
  });

  it('stamps the signature the exported file had, not the template’s at confirmation', () => {
    let s = reducer(base, { type: 'assignment/toggle', date: '2026-12-11', templateId: 't1' });
    s = reducer(s, { type: 'export/start', assignmentIds: ['2026-12-11_t1'] });
    s = reducer(s, { type: 'template/save', template: { ...s.templates[0], start: '06:00' } });
    s = reducer(s, { type: 'export/confirm' });
    expect(isStale(s.assignments[0], s.templates[0])).toBe(true);
  });

  it('confirms with the event UID the file had, even if a schedule load changed it', () => {
    let s = reducer(base, { type: 'assignment/toggle', date: '2026-12-11', templateId: 't1' });
    s = reducer(s, { type: 'export/start', assignmentIds: ['2026-12-11_t1'] });
    // A schedule from another device, loaded before confirming, brings that device's UID.
    s = {
      ...s,
      assignments: s.assignments.map((a) => ({ ...a, calendarUid: '2026-12-11_other', exportedAt: '2026-12-01T00:00:00Z' })),
    };
    s = reducer(s, { type: 'export/confirm' });
    expect(s.assignments[0].calendarUid).toBeUndefined();
    expect(s.assignments[0].exportedAt).not.toBe('2026-12-01T00:00:00Z');
  });

  it('a cancelled export puts back the earlier unconfirmed one', () => {
    let s = reducer(base, { type: 'assignment/toggle', date: '2026-12-11', templateId: 't1' });
    s = reducer(s, { type: 'assignment/toggle', date: '2026-12-12', templateId: 't1' });
    s = reducer(s, { type: 'export/start', assignmentIds: ['2026-12-11_t1'] });
    const previous = s.pendingExport;
    s = reducer(s, { type: 'export/start', assignmentIds: ['2026-12-12_t1'] });
    s = reducer(s, { type: 'export/restore', pending: previous });
    expect(s.pendingExport?.assignmentIds).toEqual(['2026-12-11_t1']);
  });
});
