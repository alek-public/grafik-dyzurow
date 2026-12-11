import type { Lang } from '../i18n';
import type { ShiftTemplate } from './types';

export const SHIFT_COLORS = [
  '#f59e0b',
  '#0ea5e9',
  '#6366f1',
  '#10b981',
  '#ef4444',
  '#ec4899',
  '#8b5cf6',
  '#64748b',
];

export const REMINDER_OPTIONS: (number | null)[] = [null, 15, 30, 60, 120];

export function newId(): string {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const NAMES: Record<Lang, [string, string][]> = {
  pl: [
    ['Dyżur dzienny', 'D'],
    ['Dyżur popołudniowy', 'P'],
    ['Dyżur nocny', 'N'],
  ],
  en: [
    ['Day shift', 'D'],
    ['Evening shift', 'E'],
    ['Night shift', 'N'],
  ],
};

const TIMES: [string, string][] = [
  ['07:00', '15:00'],
  ['15:00', '23:00'],
  ['23:00', '07:00'],
];

export function defaultTemplates(lang: Lang): ShiftTemplate[] {
  return NAMES[lang].map(([name, code], i) => ({
    id: newId(),
    name,
    code,
    color: SHIFT_COLORS[i],
    start: TIMES[i][0],
    end: TIMES[i][1],
    reminderMinutes: null,
    location: '',
  }));
}

/** Black or white text, whichever reads better on the given hex colour. */
export function textColorOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // Above ~0.18 dark text has the higher WCAG contrast ratio.
  return luminance > 0.179 ? '#0f172a' : '#ffffff';
}
