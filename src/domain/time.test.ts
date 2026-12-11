import { describe, expect, it } from 'vitest';
import { endsNextDay, monthWeeks, nominalDurationMinutes, shiftInterval, toDateKey } from './time';

// Tests run with TZ=Europe/Warsaw (see package.json).
const hours = ({ start, end }: { start: Date; end: Date }) => (end.getTime() - start.getTime()) / 3_600_000;

describe('shiftInterval', () => {
  it('keeps a day shift on the same day', () => {
    const i = shiftInterval('2026-12-11', '07:00', '15:00');
    expect(i.start.toISOString()).toBe('2026-12-11T06:00:00.000Z');
    expect(i.end.toISOString()).toBe('2026-12-11T14:00:00.000Z');
  });

  it('ends a night shift the next morning', () => {
    const i = shiftInterval('2026-12-31', '23:00', '07:00');
    expect(i.start.toISOString()).toBe('2026-12-31T22:00:00.000Z');
    expect(i.end.toISOString()).toBe('2027-01-01T06:00:00.000Z');
  });

  it('treats equal start and end as a 24-hour shift', () => {
    expect(hours(shiftInterval('2026-12-11', '07:00', '07:00'))).toBe(24);
  });

  it('lasts 9 real hours on the night clocks go back', () => {
    expect(hours(shiftInterval('2026-10-24', '23:00', '07:00'))).toBe(9);
  });

  it('lasts 7 real hours on the night clocks go forward', () => {
    expect(hours(shiftInterval('2026-03-28', '23:00', '07:00'))).toBe(7);
  });
});

describe('template durations', () => {
  it('computes nominal lengths', () => {
    expect(nominalDurationMinutes('07:00', '15:00')).toBe(480);
    expect(nominalDurationMinutes('23:00', '07:00')).toBe(480);
    expect(nominalDurationMinutes('07:00', '07:00')).toBe(1440);
    expect(endsNextDay('23:00', '07:00')).toBe(true);
    expect(endsNextDay('07:00', '15:00')).toBe(false);
  });
});

describe('monthWeeks', () => {
  it('starts weeks on Monday and pads the edges', () => {
    // December 2026 starts on a Tuesday and has 31 days.
    const weeks = monthWeeks(2026, 11);
    expect(weeks[0][0]).toBeNull();
    expect(weeks[0][1]).toMatchObject({ key: '2026-12-01', weekday: 1 });
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
  });

  it('rolls day overflow into the next month', () => {
    expect(toDateKey(2026, 11, 32)).toBe('2027-01-01');
  });
});
