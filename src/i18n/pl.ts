/** Polish (default). Plural entries use Intl.PluralRules categories. */
export const pl = {
  appName: 'Grafik Dyżurów',
  'tab.plan': 'Grafik',
  'tab.shifts': 'Dyżury',
  'tab.settings': 'Ustawienia',

  'month.prev': 'Poprzedni miesiąc',
  'month.next': 'Następny miesiąc',
  'month.today': 'Dziś',

  'palette.label': 'Wybierz dyżur',
  'palette.eraser': 'Gumka',
  'palette.hint': 'Wybierz dyżur i stukaj w dni, aby go przypisać. Stuknij ponownie, aby usunąć.',
  'palette.noTemplates': 'Najpierw dodaj dyżury w zakładce „Dyżury”.',
  'day.inCalendar': 'w kalendarzu',
  'day.stale': 'w kalendarzu, ale nieaktualny: dyżur został zmieniony po dodaniu',

  shifts: { one: '{n} dyżur', few: '{n} dyżury', many: '{n} dyżurów', other: '{n} dyżuru' },
  days: { one: '{n} dzień', few: '{n} dni', many: '{n} dni', other: '{n} dnia' },
  'summary.empty': 'Brak dyżurów w tym miesiącu.',
  'summary.hours': '{n} h',

  'export.title': 'Plik do kalendarza',
  'export.monthLabel': 'Plik obejmie dyżury z miesiąca: {month}',
  'export.scopeNew': 'Nowe ({n})',
  'export.scopeAll': 'Wszystkie ({n})',
  'export.buttonOpen': 'Otwórz plik do kalendarza',
  'export.buttonShare': 'Udostępnij plik do kalendarza',
  'export.buttonDownload': 'Pobierz plik do kalendarza',
  'export.download': 'Pobierz plik .ics',
  'export.share': 'Udostępnij plik',
  'export.nothingNew': 'Wszystkie dyżury z tego miesiąca są już w kalendarzu.',
  'export.empty': 'Zaplanuj dyżury, aby dodać je do kalendarza.',
  'export.hintOpen': 'Safari pokaże listę wydarzeń: stuknij „Dodaj wszystkie” i wybierz kalendarz.',
  'export.hintShare':
    'Tutaj plik nie trafi prosto do Kalendarza. Wyślij go sobie e-mailem (Udostępnij → Mail) i stuknij załącznik albo otwórz Grafik w Safari, gdzie wystarczy jedno stuknięcie.',
  'export.hintDownloadIos': 'Pobrany plik trafi do aplikacji Pliki, która nie doda go do Kalendarza. Otwórz Grafik w Safari, gdzie wystarczy jedno stuknięcie.',
  'export.hintDesktop':
    'Otwórz pobrany plik, a Kalendarz Apple lub Outlook zaimportuje wydarzenia. W Kalendarzu Google użyj opcji Ustawienia → Importuj.',
  'export.duplicates': 'Dyżury oznaczone ✓ są już w kalendarzu. Ponowne dodanie utworzy duplikaty.',
  'export.error': 'Nie udało się przygotować pliku. Spróbuj „Pobierz plik .ics”.',
  'export.fileName': 'kalendarz-{month}',

  'pending.question': 'Czy dyżury zostały dodane do kalendarza?',
  'pending.detail': 'Oznaczymy je jako dodane, żeby nie dodać ich drugi raz.',
  'pending.yes': 'Tak, dodane',
  'pending.no': 'Nie',
  'pending.count': 'Do potwierdzenia: {shifts}',

  'confirm.removeExported':
    'Ten dyżur jest już w Twoim kalendarzu. Usunąć go z grafiku? Z kalendarza trzeba go usunąć ręcznie.',

  'templates.title': 'Twoje dyżury',
  'templates.add': 'Dodaj dyżur',
  'templates.newTitle': 'Nowy dyżur',
  'templates.editTitle': 'Edytuj dyżur',
  'templates.edit': 'Edytuj',
  'templates.delete': 'Usuń',
  'templates.save': 'Zapisz',
  'templates.cancel': 'Anuluj',
  'templates.empty': 'Nie masz jeszcze żadnych dyżurów. Dodaj pierwszy.',
  'templates.confirmDelete': 'Usunąć „{name}”? Z grafiku znikną też przypisane dni: {n}.',
  'templates.confirmDeleteUnused': 'Usunąć „{name}”?',
  'templates.deleteExportedNote': 'Wydarzenia już dodane do kalendarza (dni: {n}) trzeba z niego usunąć ręcznie.',
  'templates.editedExported':
    'Ten dyżur jest już w kalendarzu (dni: {n}). Edycja nie zaktualizuje tamtych wydarzeń, a dni zostaną oznaczone jako nieaktualne (!).',

  'templates.transferHint': 'Masz już swoje dyżury w Grafiku na innym urządzeniu?',
  'templates.transferLink': 'Przenieś je stamtąd',

  'transfer.title': 'Przenieś dyżury na inne urządzenie',
  'transfer.intro':
    'Grafik na telefonie i na laptopie ma osobną pamięć. Aby mieć te same dyżury na obu, zapisz tu ich listę do pliku, prześlij go na drugie urządzenie (np. e-mailem lub przez AirDrop) i tam wczytaj.',
  'transfer.scope':
    'Plik zawiera tylko listę dyżurów (nazwy, godziny, kolory, przypomnienia), bez zaplanowanych dni: te przeniesiesz niżej. Nic nie trafia do kalendarza: do tego służy „Plik do kalendarza” w zakładce Grafik.',
  'transfer.save': 'Zapisz listę dyżurów',
  'transfer.load': 'Wczytaj listę dyżurów',
  'transfer.fileName': 'lista-dyzurow-{date}',
  'transfer.saveError': 'Nie udało się zapisać pliku.',
  'transfer.previewLabel': 'Podgląd wczytywania',
  'transfer.preview': 'W pliku: {shifts}',
  'transfer.added': 'Zostaną dodane:',
  'transfer.updated': 'Zostaną zastąpione wersją z pliku (ten sam skrót):',
  'transfer.unchanged': 'Już są na tym urządzeniu:',
  'transfer.missing': 'Są tylko na tym urządzeniu:',
  'transfer.removeMissing': 'Usuń je, aby lista dyżurów była taka sama jak w pliku',
  'transfer.removeMissingDays': 'Z grafiku znikną też zaplanowane dni: {n}.',
  'transfer.keepNote': 'Nic nie zostanie usunięte: pozostałe dyżury i zaplanowane dni zostają.',
  'transfer.nothingToDo': 'Lista dyżurów na tym urządzeniu jest już taka sama jak w pliku.',
  'transfer.staleNote':
    'Część zastępowanych dyżurów jest już w kalendarzu. Te dni zostaną oznaczone jako nieaktualne (!).',
  'transfer.confirm': 'Wczytaj',
  'transfer.done': 'Wczytano. Dodane: {added}, zastąpione: {updated}, usunięte: {removed}.',
  'transfer.error.notShiftsFile': 'To nie jest lista dyżurów zapisana w Grafiku Dyżurów.',
  'transfer.error.notScheduleFile': 'To nie jest grafik zapisany w Grafiku Dyżurów.',
  'transfer.error.scheduleFile': 'To jest plik z grafikiem. Wczytaj go niżej, przyciskiem „Wczytaj grafik”.',
  'transfer.error.shiftsFile': 'To jest lista dyżurów. Wczytaj ją wyżej, przyciskiem „Wczytaj listę dyżurów”.',
  'transfer.error.calendarFile':
    'To plik kalendarza (.ics). Tu wczytasz tylko listę dyżurów (.json), zapisaną przyciskiem „Zapisz listę dyżurów”.',
  'transfer.error.newerVersion': 'Ten plik pochodzi z nowszej wersji aplikacji. Odśwież aplikację i spróbuj ponownie.',
  'transfer.error.damaged': 'Plik jest uszkodzony lub niepełny.',
  'transfer.error.empty': 'Plik nie zawiera żadnych dyżurów.',
  'schedule.title': 'Przenieś grafik na inne urządzenie',
  'schedule.intro':
    'Plik zawiera zaplanowane dni ze wszystkich miesięcy i dyżury, których używają. Na drugim urządzeniu te dni będą wyglądać tak jak w pliku. Nic nie trafia do kalendarza.',
  'schedule.save': 'Zapisz grafik',
  'schedule.load': 'Wczytaj grafik',
  'schedule.fileName': 'grafik-{date}',
  'schedule.preview': 'W pliku: {days}, od {from} do {to}',
  'schedule.added': 'Nowe dni: {n}',
  'schedule.changed': 'Dni, które zmienią się na takie jak w pliku: {n}',
  'schedule.unchanged': 'Dni już takie same: {n}',
  'schedule.stamps': 'Dni, które zostaną oznaczone jako dodane do kalendarza (✓): {n}',
  'schedule.addedShifts': 'Do listy dyżurów zostaną dodane:',
  'schedule.differing': 'Te dyżury są tu inne niż w pliku. Dni dostaną wersję z tego urządzenia:',
  'schedule.replacedExported':
    'Część zastępowanych dni jest już w kalendarzu (dni: {n}). Te wydarzenia trzeba z niego usunąć ręcznie.',
  'schedule.becomeStale':
    'Część dni z tymi dyżurami jest już w kalendarzu w wersji z pliku (dni: {n}). Zostaną oznaczone jako nieaktualne (!).',
  'schedule.missing': 'Dni zaplanowane tylko na tym urządzeniu: {n}',
  'schedule.removeMissing': 'Usuń je, aby grafik był taki sam jak w pliku',
  'schedule.keepNote': 'Pozostałe dni na tym urządzeniu zostają bez zmian.',
  'schedule.nothingToDo': 'Grafik na tym urządzeniu jest już taki sam jak w pliku.',
  'schedule.done': 'Wczytano. Nowe dni: {added}, zmienione: {changed}, usunięte: {removed}.',
  'schedule.doneStamps': 'Oznaczone jako dodane do kalendarza: {n}.',
  'transfer.error.read': 'Nie udało się odczytać pliku.',

  'field.name': 'Nazwa',
  'field.code': 'Skrót',
  'field.codeHint': '1–3 znaki widoczne w grafiku',
  'field.color': 'Kolor',
  'field.start': 'Początek',
  'field.end': 'Koniec',
  'field.reminder': 'Przypomnienie',
  'field.location': 'Miejsce (opcjonalnie)',
  'field.hour': 'Godzina',
  'field.minute': 'Minuty',
  'field.nextDay': 'następnego dnia',
  'field.duration': 'Czas trwania: {n}',
  'field.required': 'To pole jest wymagane',
  'field.invalidTime': 'Podaj godzinę',
  'field.codeTaken': 'Ten skrót ma już inny dyżur',

  'reminder.none': 'Brak',
  'reminder.minutes': '{n} min wcześniej',
  'reminder.hours': '{n} h wcześniej',

  'settings.language': 'Język',
  'settings.howTitle': 'Jak to działa',
  'settings.how1':
    'Zdefiniuj swoje dyżury i zaznacz dni w grafiku. Aplikacja przygotuje z nich plik do kalendarza (.ics), który dodasz do Kalendarza jednym stuknięciem. Sama aplikacja niczego do kalendarza nie wpisuje.',
  'settings.how2':
    'Aplikacja nigdy nie prosi o login do konta Apple ani Google i nie przechowuje żadnych haseł.',
  'settings.how3':
    'Wydarzeń dodanych z pliku nie da się później zmienić z aplikacji. Jeśli grafik się zmieni, popraw lub usuń wydarzenie w Kalendarzu, a nowe dyżury dodaj ponownie.',
  'settings.iosTitle': 'Na iPhonie',
  'settings.ios1':
    'Najwygodniej w Safari: tam dodanie dyżurów do Kalendarza to jedno stuknięcie w „Dodaj wszystkie”.',
  'settings.ios2':
    'Safari może usunąć dane strony, jeśli nie otworzysz jej przez 7 dni. Aplikacja dodana do ekranu początkowego (Udostępnij → Do ekranu początk.) zachowuje grafik, ale plik kalendarza może tylko udostępnić, np. wysłać e-mailem do siebie.',
  'settings.data': 'Dane',
  'settings.dataNote': 'Twój grafik jest zapisany tylko na tym urządzeniu.',
  'storage.error': 'Nie udało się zapisać danych na tym urządzeniu. Zamknięcie aplikacji może je utracić.',
  'settings.reset': 'Usuń wszystkie dane',
  'settings.confirmReset': 'Usunąć wszystkie dyżury i cały grafik? Wydarzeń w kalendarzu to nie usunie.',
} satisfies Record<string, string | PluralForms>;

export interface PluralForms {
  one: string;
  few?: string;
  many?: string;
  other: string;
}
