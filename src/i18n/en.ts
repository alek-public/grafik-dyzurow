import type { Dictionary } from './index';

export const en: Dictionary = {
  appName: 'Shift Planner',
  'tab.plan': 'Schedule',
  'tab.shifts': 'Shifts',
  'tab.settings': 'Settings',

  'month.prev': 'Previous month',
  'month.next': 'Next month',
  'month.today': 'Today',

  'palette.label': 'Pick a shift',
  'palette.eraser': 'Eraser',
  'palette.hint': 'Pick a shift, then tap days to assign it. Tap again to remove it.',
  'palette.noTemplates': 'Add your shifts in the “Shifts” tab first.',
  'day.inCalendar': 'in calendar',
  'day.stale': 'in calendar but out of date: the shift was edited after adding',

  shifts: { one: '{n} shift', other: '{n} shifts' },
  'summary.empty': 'No shifts this month.',
  'summary.hours': '{n} h',

  'export.title': 'Calendar file',
  'export.monthLabel': 'The file covers shifts in {month}',
  'export.scopeNew': 'New ({n})',
  'export.scopeAll': 'All ({n})',
  'export.buttonOpen': 'Open calendar file',
  'export.buttonShare': 'Share calendar file',
  'export.buttonDownload': 'Download calendar file',
  'export.download': 'Download .ics file',
  'export.share': 'Share file',
  'export.nothingNew': 'All shifts this month are already in your calendar.',
  'export.empty': 'Plan some shifts to add them to your calendar.',
  'export.hintOpen': 'Safari will show the events: tap “Add All” and choose a calendar.',
  'export.hintShare':
    'From here the file can’t go straight to Calendar. Email it to yourself (Share → Mail) and tap the attachment, or open the app in Safari, where it takes one tap.',
  'export.hintDownloadIos': 'The download goes to the Files app, which can’t add it to Calendar. Open the app in Safari, where it takes one tap.',
  'export.hintDesktop':
    'Open the downloaded file and Apple Calendar or Outlook will import the events. In Google Calendar use Settings → Import.',
  'export.duplicates': 'Shifts marked ✓ are already in your calendar. Adding them again creates duplicates.',
  'export.error': 'Could not prepare the file. Try “Download .ics file”.',
  'export.fileName': 'shifts-{month}',

  'pending.question': 'Were the shifts added to your calendar?',
  'pending.detail': 'We’ll mark them as added so you don’t add them twice.',
  'pending.yes': 'Yes, added',
  'pending.no': 'No',
  'pending.count': 'To confirm: {shifts}',

  'confirm.removeExported':
    'This shift is already in your calendar. Remove it from the schedule? You’ll need to delete it from the calendar yourself.',

  'templates.title': 'Your shifts',
  'templates.add': 'Add shift',
  'templates.newTitle': 'New shift',
  'templates.editTitle': 'Edit shift',
  'templates.edit': 'Edit',
  'templates.delete': 'Delete',
  'templates.save': 'Save',
  'templates.cancel': 'Cancel',
  'templates.empty': 'You have no shifts yet. Add your first one.',
  'templates.confirmDelete': 'Delete “{name}”? Days it’s assigned to will be cleared too: {n}.',
  'templates.confirmDeleteUnused': 'Delete “{name}”?',
  'templates.deleteExportedNote': 'Events already in your calendar (days: {n}) must be deleted there by hand.',
  'templates.editedExported':
    'This shift is already in your calendar (days: {n}). Editing it won’t update those events; those days will be marked out of date (!).',

  'templates.transferHint': 'Already set up your shifts in the app on another device?',
  'templates.transferLink': 'Bring them over',

  'transfer.title': 'Move shifts to another device',
  'transfer.intro':
    'The app on your phone and on your laptop keep separate storage. To have the same shifts on both, save them to a file here, send it to the other device (e.g. by email or AirDrop) and load it there.',
  'transfer.scope':
    'The file holds only your shift definitions (names, times, colours, reminders), not your planned days. Nothing goes to your calendar: that’s what “Calendar file” on the Schedule tab is for.',
  'transfer.save': 'Save shift list',
  'transfer.load': 'Load shift list',
  'transfer.fileName': 'shift-planner-shifts-{date}',
  'transfer.saveError': 'Couldn’t save the file.',
  'transfer.previewLabel': 'Import preview',
  'transfer.preview': 'In the file: {shifts}',
  'transfer.added': 'Will be added:',
  'transfer.updated': 'Will be replaced by the file’s version (same code):',
  'transfer.missing': 'Only on this device:',
  'transfer.removeMissing': 'Delete them so the shift list matches the file',
  'transfer.removeMissingDays': 'Planned days using them will be cleared too: {n}.',
  'transfer.unchanged': 'Already on this device:',
  'transfer.keepNote': 'Nothing will be deleted: your other shifts and planned days stay.',
  'transfer.nothingToDo': 'The shift list on this device already matches the file.',
  'transfer.staleNote':
    'Some of the shifts being replaced are already in your calendar. Those days will be marked out of date (!).',
  'transfer.confirm': 'Load',
  'transfer.done': 'Loaded. Added: {added}, replaced: {updated}, deleted: {removed}.',
  'transfer.error.notShiftsFile': 'This isn’t a shift list saved by Shift Planner.',
  'transfer.error.calendarFile':
    'This is a calendar file (.ics). Here you can only load a shift list (.json) saved with “Save shift list”.',
  'transfer.error.newerVersion': 'This file comes from a newer version of the app. Reload the app and try again.',
  'transfer.error.damaged': 'The file is damaged or incomplete.',
  'transfer.error.empty': 'The file contains no shifts.',
  'transfer.error.read': 'Couldn’t read the file.',

  'field.name': 'Name',
  'field.code': 'Code',
  'field.codeHint': '1–3 characters shown in the schedule',
  'field.color': 'Colour',
  'field.start': 'Start',
  'field.end': 'End',
  'field.reminder': 'Reminder',
  'field.location': 'Location (optional)',
  'field.hour': 'Hour',
  'field.minute': 'Minutes',
  'field.nextDay': 'next day',
  'field.duration': 'Length: {n}',
  'field.required': 'This field is required',
  'field.invalidTime': 'Enter a time',
  'field.codeTaken': 'Another shift already uses this code',

  'reminder.none': 'None',
  'reminder.minutes': '{n} min before',
  'reminder.hours': '{n} h before',

  'settings.language': 'Language',
  'settings.howTitle': 'How it works',
  'settings.how1':
    'Define your shifts and mark days in the schedule. The app turns them into a calendar file (.ics) that you add to your calendar with one tap. The app itself never writes to your calendar.',
  'settings.how2': 'The app never asks you to sign in to Apple or Google and stores no passwords.',
  'settings.how3':
    'Events added from a file can’t be changed from the app later. If your schedule changes, edit or delete the event in your calendar and add the new shifts again.',
  'settings.iosTitle': 'On iPhone',
  'settings.ios1': 'It works best in Safari: adding shifts to Calendar takes one tap on “Add All”.',
  'settings.ios2':
    'Safari may clear site data if you don’t open the site for 7 days. Added to the Home Screen (Share → Add to Home Screen), the app keeps your schedule, but it can only share the calendar file, e.g. email it to yourself.',
  'settings.data': 'Data',
  'settings.dataNote': 'Your schedule is stored only on this device.',
  'storage.error': 'Couldn’t save your changes on this device. Closing the app may lose them.',
  'settings.reset': 'Delete all data',
  'settings.confirmReset': 'Delete all shifts and the whole schedule? Events in your calendar won’t be removed.',
};
