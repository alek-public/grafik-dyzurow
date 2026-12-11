import { canShareFile, downloadFile, shareFile } from '../platform/files';
import { buildIcs } from './ics';
import type { AddEventsResult, CalendarEvent, CalendarProvider } from './types';

/**
 * How the generated .ics file reaches the calendar app:
 * - open:     served from a real URL by the service worker; Safari on iOS shows its
 *             calendar preview with "Add All". Falls back to download without a service worker.
 * - share:    the system share sheet with the file attached.
 * - download: a regular file download (desktop: open the file to import it).
 */
export type IcsDelivery = 'open' | 'share' | 'download';

/** Must match the runtime cache configured in vite.config.ts. */
const EXPORT_CACHE = 'ics-export';
const MIME = 'text/calendar;charset=utf-8';

export function isIOS(): boolean {
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac; touch support tells them apart.
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

export function canOpenViaServiceWorker(): boolean {
  return 'serviceWorker' in navigator && !!navigator.serviceWorker.controller && 'caches' in window;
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
 * file (WebKit has known download bugs there): it shares the file instead.
 */
export function preferredDelivery(): IcsDelivery {
  if (!isIOS()) return 'download';
  if (isStandalone()) return canShareFiles() ? 'share' : 'download';
  return canOpenViaServiceWorker() ? 'open' : 'download';
}

function safeFileName(name: string): string {
  return name.replace(/[^\p{L}\p{N}_-]+/gu, '-') + '.ics';
}

async function openViaServiceWorker(fileName: string, ics: string): Promise<void> {
  const url = new URL(`export/${encodeURIComponent(fileName)}`, document.baseURI);
  const cache = await caches.open(EXPORT_CACHE);
  for (const request of await cache.keys()) await cache.delete(request);
  await cache.put(url, new Response(ics, { headers: { 'Content-Type': MIME } }));
  window.location.assign(url.href);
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
        if (canOpenViaServiceWorker()) {
          await openViaServiceWorker(fileName, ics);
          return { kind: 'handed-off' };
        }
        download(fileName, ics);
        return { kind: 'handed-off' };
      case 'share':
        return (await share(fileName, ics, context.name)) ? { kind: 'handed-off' } : { kind: 'cancelled' };
      case 'download':
        download(fileName, ics);
        return { kind: 'handed-off' };
    }
  }
}
