/**
 * Provider-neutral calendar abstraction. The app turns planned shifts into CalendarEvents
 * and hands them to a provider; providers know nothing about shifts.
 */
export interface CalendarEvent {
  /** Stable across exports, so providers that support it can update instead of duplicate. */
  uid: string;
  title: string;
  start: Date;
  end: Date;
  location?: string;
  description?: string;
  /** Minutes before start for an alert. */
  reminderMinutes?: number;
}

export interface ProviderCapabilities {
  /** Writes into the calendar itself, rather than handing a file to the user. */
  directWrite: boolean;
  /** Can change events it added earlier. */
  update: boolean;
  /** Can remove events it added earlier. */
  remove: boolean;
}

export type AddEventsResult =
  /** Events were given to another app (file, share sheet); only the user knows if they landed. */
  | { kind: 'handed-off' }
  /** Events were written; ids map event uid → provider's own event id. */
  | { kind: 'written'; externalIds: Record<string, string> }
  | { kind: 'cancelled' };

export interface CalendarProvider {
  readonly id: string;
  readonly capabilities: ProviderCapabilities;
  /** Base name for anything the provider produces, e.g. a file name without extension. */
  addEvents(events: CalendarEvent[], context: { name: string }): Promise<AddEventsResult>;
  /** Only for providers with capabilities.remove. */
  removeEvents?(externalIds: string[]): Promise<void>;
}
