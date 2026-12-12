/** Calendar date in the user's local time, formatted YYYY-MM-DD. */
export type DateKey = string;

/** Wall-clock time of day, formatted HH:MM (24h). */
export type TimeOfDay = string;

/**
 * A reusable shift definition, e.g. "Night shift 23:00–07:00".
 * Start and end are wall-clock times: an end at or before the start means the shift
 * ends the next day (end equal to start is a 24-hour shift). Storing wall-clock times
 * rather than a duration keeps a 23:00–07:00 shift ending at 07:00 on DST-change nights.
 */
export interface ShiftTemplate {
  id: string;
  name: string;
  /** 1–3 characters shown in the month grid. */
  code: string;
  color: string;
  start: TimeOfDay;
  end: TimeOfDay;
  /** Minutes before the start for a calendar alert, or null for none. */
  reminderMinutes: number | null;
  location: string;
}

/** A shift template placed on a specific day. */
export interface Assignment {
  /** Deterministic: `${date}_${templateId}`, so the calendar UID stays stable. */
  id: string;
  date: DateKey;
  templateId: string;
  /** ISO timestamp of when the user confirmed it reached their calendar. */
  exportedAt: string | null;
  /**
   * The template's calendar-relevant fields at export time (see eventSignature). When it no
   * longer matches the template, the calendar event is out of date. Missing in older data.
   */
  exportedSignature?: string | null;
  /**
   * The calendar UID base when it isn't `id`: a day moved from another device keeps the UID its
   * events got there (that device's shift id differs), so re-exporting updates them in place.
   */
  calendarUid?: string;
}

/** An export handed to the calendar app that the user has not yet confirmed. */
export interface PendingExport {
  assignmentIds: string[];
  startedAt: string;
  /**
   * Each assignment's eventSignature at hand-off: what the file actually contained. Confirming
   * stamps these, so a shift edited before confirmation still shows as stale. Missing in older data.
   */
  signatures?: Record<string, string>;
  /**
   * Each assignment's calendar UID base at hand-off (see Assignment.calendarUid): a schedule
   * loaded before confirming may change it, but the file named its events with this one.
   */
  uids?: Record<string, string>;
}

export interface AppData {
  version: 1;
  templates: ShiftTemplate[];
  assignments: Assignment[];
  pendingExport: PendingExport | null;
}
