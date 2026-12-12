import type { CalendarEvent } from '../calendar/types';
import { shiftInterval } from './time';
import type { Assignment, ShiftTemplate } from './types';

/** Fields of a template that end up in the calendar event. */
export function eventSignature(template: ShiftTemplate): string {
  return JSON.stringify([template.name, template.start, template.end, template.reminderMinutes, template.location]);
}

/** Exported, but the template changed since, so the calendar event no longer matches. */
export function isStale(assignment: Assignment, template: ShiftTemplate): boolean {
  return !!assignment.exportedAt && !!assignment.exportedSignature && assignment.exportedSignature !== eventSignature(template);
}

export function assignmentId(date: string, templateId: string): string {
  return `${date}_${templateId}`;
}

export function assignmentToEvent(assignment: Assignment, template: ShiftTemplate): CalendarEvent {
  const { start, end } = shiftInterval(assignment.date, template.start, template.end);
  return {
    uid: `${assignment.calendarUid ?? assignment.id}@grafik-zmian`,
    title: template.name,
    start,
    end,
    location: template.location.trim() || undefined,
    reminderMinutes: template.reminderMinutes ?? undefined,
  };
}

/** Real worked hours of the given assignments (accounts for DST nights). */
export function totalHours(assignments: Assignment[], templates: Map<string, ShiftTemplate>): number {
  let ms = 0;
  for (const a of assignments) {
    const t = templates.get(a.templateId);
    if (!t) continue;
    const { start, end } = shiftInterval(a.date, t.start, t.end);
    ms += end.getTime() - start.getTime();
  }
  return ms / 3_600_000;
}
