import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { en } from './en';
import { pl, type PluralForms } from './pl';

export type Lang = 'pl' | 'en';
export const LANGS: { id: Lang; label: string; locale: string }[] = [
  { id: 'pl', label: 'Polski', locale: 'pl-PL' },
  { id: 'en', label: 'English', locale: 'en-GB' },
];

type Pl = typeof pl;
/** Every language must provide every key; plural keys may use any plural categories. */
export type Dictionary = { [K in keyof Pl]: Pl[K] extends string ? string : PluralForms };
type TextKey = { [K in keyof Pl]: Pl[K] extends string ? K : never }[keyof Pl];
type PluralKey = { [K in keyof Pl]: Pl[K] extends string ? never : K }[keyof Pl];

const DICTIONARIES: Record<Lang, Dictionary> = { pl, en };

function fill(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

export interface I18n {
  lang: Lang;
  locale: string;
  t: (key: TextKey, params?: Record<string, string | number>) => string;
  /** Picks the plural form for n and fills {n} (formatted for the locale). */
  plural: (key: PluralKey, n: number) => string;
  formatNumber: (n: number) => string;
}

export function createI18n(lang: Lang): I18n {
  const dict = DICTIONARIES[lang];
  const locale = LANGS.find((l) => l.id === lang)!.locale;
  const rules = new Intl.PluralRules(locale);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  return {
    lang,
    locale,
    t: (key, params = {}) => fill(dict[key] as string, params),
    plural: (key, n) => {
      const forms = dict[key] as PluralForms;
      const category = rules.select(n) as keyof PluralForms;
      return fill(forms[category] ?? forms.other, { n: number.format(n) });
    },
    formatNumber: (n) => number.format(n),
  };
}

const I18nContext = createContext<(I18n & { setLang: (lang: Lang) => void }) | null>(null);

export function I18nProvider({
  lang,
  onChange,
  children,
}: {
  lang: Lang;
  onChange: (lang: Lang) => void;
  children: ReactNode;
}) {
  const setLang = useCallback((l: Lang) => onChange(l), [onChange]);
  const value = useMemo(() => ({ ...createI18n(lang), setLang }), [lang, setLang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n outside I18nProvider');
  return ctx;
}
