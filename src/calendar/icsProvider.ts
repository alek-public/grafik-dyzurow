import { canShareFile, downloadFile, shareFile } from '../platform/files';
import { buildIcs } from './ics';
import type { AddEventsResult, CalendarEvent, CalendarProvider } from './types';

/**
 * How the generated .ics file reaches the calendar app:
 * - open:     Safari on iOS navigates to the file as a blob: URL and shows its calendar
 *             preview with "Add All".
 * - share:    the system share sheet with the file attached.
 * - download: a regular file download (desktop: open the file to import it).
 */
export type IcsDelivery = 'open' | 'share' | 'download';

const MIME = 'text/calendar;charset=utf-8';

export function isIOS(): boolean {
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac; touch support tells them apart.
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

/**
 * Safari itself, not another iOS browser or an app's built-in browser: only Safari is known
 * to show Calendar's "Add All" sheet for a calendar file. Those others lack "Version/…Safari/"
 * or add their own token (CriOS, FxiOS…).
 */
export function isSafari(): boolean {
  const ua = navigator.userAgent;
  return /Version\/[\d.]+.*Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|YaBrowser/.test(ua);
}

export function canShareFiles(): boolean {
  return canShareFile('probe.ics', 'text/calendar');
}

/** Launched from the Home Screen rather than in a browser tab. */
export function isStandalone(): boolean {
  return (
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    window.matchMedia?.('(display-mode: standalone)').matches === true
  );
}

/**
 * The delivery the main button uses on this device.
 * Only Safari (and Mail) hand an .ics to Calendar with "Add All"; the share sheet has no
 * Calendar target. A Home Screen app has no back button, so it never navigates to the
 * file (WebKit has known download bugs there). It and other iOS browsers share the file
 * instead, so it can be mailed to oneself.
 */
export function preferredDelivery(): IcsDelivery {
  if (!isIOS()) return 'download';
  if (!isStandalone() && isSafari()) return 'open';
  return canShareFiles() ? 'share' : 'download';
}

function safeFileName(name: string): string {
  return name.replace(/[^\p{L}\p{N}_-]+/gu, '-') + '.ics';
}

/**
 * iOS hands a calendar file to its own downloader, which fetches the URL again outside the
 * page, so a service-worker URL 404s on a static host. A blob: URL holds the file in the
 * browser and is expected to survive that second fetch (reported working in Safari on an
 * iPhone; check on a device after changing this). Revoked only on the next export: the user
 * may take a while to confirm Safari's prompt.
 */
let lastBlobUrl: string | null = null;

function openAsBlob(ics: string): void {
  if (lastBlobUrl) URL.revokeObjectURL(lastBlobUrl);
  lastBlobUrl = URL.createObjectURL(new Blob([ics], { type: MIME }));
  window.location.href = lastBlobUrl;
}

function download(fileName: string, ics: string): void {
  downloadFile(fileName, ics, MIME);
}

function share(fileName: string, ics: string, title: string): Promise<boolean> {
  return shareFile(fileName, ics, 'text/calendar', title);
}

/** Hands events over as an iCalendar file. Cannot update or remove them later. */
export class IcsFileProvider implements CalendarProvider {
  readonly id = 'ics';
  readonly capabilities = { directWrite: false, update: false, remove: false };

  constructor(private readonly delivery: IcsDelivery) {}

  async addEvents(events: CalendarEvent[], context: { name: string }): Promise<AddEventsResult> {
    const ics = buildIcs(events);
    const fileName = safeFileName(context.name);
    switch (this.delivery) {
      case 'open':
        openAsBlob(ics);
        return { kind: 'handed-off' };
      case 'share':
        return (await share(fileName, ics, context.name)) ? { kind: 'handed-off' } : { kind: 'cancelled' };
      case 'download':
        download(fileName, ics);
        return { kind: 'handed-off' };
    }
  }
}
