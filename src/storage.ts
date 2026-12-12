import { defaultTemplates } from './domain/defaults';
import type { AppData } from './domain/types';
import type { Lang } from './i18n';

// Only shift plans live here: no credentials or tokens are ever stored.
const DATA_KEY = 'grafik-zmian:data';
const LANG_KEY = 'grafik-zmian:lang';

// Storage can throw (Safari with all cookies blocked): the language then lasts for this visit only.
export function loadLang(): Lang {
  try {
    return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'pl';
  } catch {
    return 'pl';
  }
}

export function saveLang(lang: Lang): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // Not saved; the app keeps the language in memory.
  }
}

export function initialData(lang: Lang): AppData {
  return { version: 1, templates: defaultTemplates(lang), assignments: [], pendingExport: null };
}

export function loadData(lang: Lang): AppData {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if (raw) {
      const data = JSON.parse(raw) as AppData;
      if (data.version === 1 && Array.isArray(data.templates) && Array.isArray(data.assignments)) {
        return { ...data, pendingExport: data.pendingExport ?? null };
      }
    }
  } catch {
    // Corrupt data: start fresh rather than crash.
  }
  return initialData(lang);
}

export function saveData(data: AppData): void {
  localStorage.setItem(DATA_KEY, JSON.stringify(data));
}

export function clearData(): void {
  localStorage.removeItem(DATA_KEY);
}

/** Asks the browser not to evict our storage (Safari may clear unused site data after 7 days). */
export function requestPersistentStorage(): void {
  navigator.storage?.persist?.().catch(() => {});
}
