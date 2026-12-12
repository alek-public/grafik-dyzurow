# Grafik Dyżurów / Shift Planner

PWA for shift workers: define your shifts, mark them on a month grid, and add them to your
calendar as an `.ics` file. No account sign-in and no stored credentials. Polish by default,
English in Settings.

## Run

```bash
npm install
npm run dev        # http://localhost:5173 (no service worker in dev)
npm test           # unit tests (run in Europe/Warsaw time zone)
npm run build      # production build in dist/
npm run preview    # serve dist/ with the service worker active
```

Every push to `main` runs the tests and deploys to GitHub Pages
(`.github/workflows/pages.yml`): https://alek-public.github.io/grafik-dyzurow/. The repository's
Settings → Pages → Source must be set to "GitHub Actions". The build uses relative paths, so it
also works on any other static HTTPS host and under any sub-path.

## How events reach the calendar

`src/calendar/` holds a provider-neutral `CalendarProvider` interface. `IcsFileProvider` is the
only provider for now, with three ways to deliver the file:

- **open** (default in an iPhone Safari tab): the app navigates to the file as a `blob:` URL
  with type `text/calendar`, and Safari shows its "Add All" preview. Don't serve the file from
  a service-worker URL: iOS downloads it again outside the service worker and gets a 404.
- **share** (default in the iPhone Home Screen app and other iOS browsers): the system share
  sheet, with the file attached. The share sheet has no Calendar option, so the hint suggests
  emailing the file to yourself, or using Safari. The Home Screen app never navigates to the
  file because it has no back button.
- **download** (desktop default): a regular download; opening the file imports it.

A file can't tell the app whether the import worked, so the app asks the user to confirm. It then
marks those shifts ✓, and "New" (Nowe) exports skip them. Exports cover the month on screen.

A future `GoogleCalendarProvider` can write directly (`directWrite`, `update`, `remove`) and
return `{ kind: 'written' }`.

## Moving shifts to another device

Each browser and each Home Screen app has its own storage, so the phone and the laptop don't
share data. Settings → "Move shifts to another device" saves the shift definitions (not the
planned days) to a `.json` file in the `grafik-zmian/shifts` format (`src/domain/transfer.ts`),
and loads such a file on the other device. On iPhone the file goes through the share sheet
(Save to Files, AirDrop, Mail); elsewhere it downloads.

A shift in the file replaces the local one with the same code (or, failing that, the same id)
and keeps the local id, so planned days stay attached; the rest are added. Shifts only on this
device are kept unless the user ticks "delete them" for an exact copy. That box starts ticked
only when none of them has planned days. A preview shows each replacement as before → after
and warns about planned days that would be cleared, before anything changes.

Settings → "Move the schedule to another device" does the same for the planned days, in the
`grafik-zmian/schedule` format (`src/domain/scheduleTransfer.ts`). Days name their shift by code,
and the file carries the shifts it uses. On load:

- Each date in the file ends up exactly as in the file; other dates stay unless the user ticks
  "delete them" for an exact copy (unticked by default).
- Shifts are matched by code and never changed: a shift that differs from the file is listed,
  and the days use this device's version. A shift this device lacks is added.
- The "in the calendar" (✓) stamp travels with each day; when both devices have one, the newer wins.

Both transfers are deliberately kept apart from the calendar export: they live in Settings, use
`.json`, and a file of the wrong kind (`.ics`, or the other transfer's file) gets its own error message.

## Polish wording

In Polish "zmiana" means both "shift" and "change", so the UI says "dyżur" (Dyżury, Twoje
dyżury, Zapisz listę dyżurów), and the app is called "Grafik Dyżurów". Storage keys, calendar
UIDs and the file format id still say `grafik-zmian`. Don't rename them: that would orphan saved
data and calendar events.

## Verify on an iPhone

Delivery behaviour differs between Safari and a Home Screen app, and it has not yet been tested
on a device. Check all three delivery options in both modes.
