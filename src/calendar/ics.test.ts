import { describe, expect, it } from 'vitest';
import { buildIcs, escapeText, foldLine, formatTrigger } from './ics';

describe('buildIcs', () => {
  const now = new Date('2026-12-11T10:00:00Z');
  const ics = buildIcs(
    [
      {
        uid: '2026-12-11_abc@grafik-zmian',
        title: 'Zmiana nocna',
        start: new Date('2026-12-11T22:00:00Z'),
        end: new Date('2026-12-12T06:00:00Z'),
        location: 'Szpital, oddz. 3; piętro 2',
        reminderMinutes: 60,
      },
    ],
    now,
  );

  it('uses CRLF line endings and wraps events in a calendar', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
  });

  it('writes UTC times, a stable UID and an escaped location', () => {
    expect(ics).toContain('UID:2026-12-11_abc@grafik-zmian\r\n');
    expect(ics).toContain('DTSTAMP:20261211T100000Z\r\n');
    expect(ics).toContain('DTSTART:20261211T220000Z\r\n');
    expect(ics).toContain('DTEND:20261212T060000Z\r\n');
    expect(ics).toContain('LOCATION:Szpital\\, oddz. 3\\; piętro 2\r\n');
  });

  it('adds an alarm before the start', () => {
    expect(ics).toContain('BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:Zmiana nocna\r\nTRIGGER:-PT1H\r\nEND:VALARM');
  });
});

describe('helpers', () => {
  it('escapes TEXT values', () => {
    expect(escapeText('a\\b;c,d\ne')).toBe('a\\\\b\\;c\\,d\\ne');
  });

  it('formats alarm triggers', () => {
    expect(formatTrigger(15)).toBe('-PT15M');
    expect(formatTrigger(90)).toBe('-PT1H30M');
    expect(formatTrigger(120)).toBe('-PT2H');
  });

  it('folds long lines at 75 octets without splitting multi-byte characters', () => {
    const line = 'SUMMARY:' + 'żółć '.repeat(30);
    const folded = foldLine(line);
    const encoder = new TextEncoder();
    const parts = folded.split('\r\n');
    expect(parts.length).toBeGreaterThan(1);
    for (const part of parts) expect(encoder.encode(part).length).toBeLessThanOrEqual(75);
    expect(parts.slice(1).every((p) => p.startsWith(' '))).toBe(true);
    expect(parts.map((p, i) => (i ? p.slice(1) : p)).join('')).toBe(line);
  });
});
