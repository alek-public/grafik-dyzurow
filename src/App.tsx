import { useEffect, useState } from 'react';
import { PlanView } from './components/PlanView';
import { SettingsView } from './components/SettingsView';
import { TemplatesView } from './components/TemplatesView';
import { I18nProvider, useI18n, type Lang } from './i18n';
import { AppStateProvider, useAppState } from './state';
import { loadLang, saveLang } from './storage';

type Tab = 'plan' | 'shifts' | 'settings';

export function App() {
  const [lang, setLang] = useState<Lang>(loadLang);
  useEffect(() => {
    saveLang(lang);
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <I18nProvider lang={lang} onChange={setLang}>
      <AppStateProvider lang={lang}>
        <Shell />
      </AppStateProvider>
    </I18nProvider>
  );
}

const TAB_ICONS: Record<Tab, string> = {
  plan: 'M7 3v3M17 3v3M4 9h16M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z',
  shifts: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
};

function Shell() {
  const { t } = useI18n();
  const { saveFailed } = useAppState();
  const [tab, setTab] = useState<Tab>('plan');
  const [brush, setBrush] = useState<string | null>(null);
  const openTransfer = () => {
    setTab('settings');
    // Focus (which also scrolls) so keyboard and screen reader users land on the card too.
    requestAnimationFrame(() => document.getElementById('transfer-title')?.focus());
  };
  useEffect(() => {
    document.title = t('appName');
  }, [t]);

  return (
    <div className="app">
      <header className="app-header">
        <h1>{t('appName')}</h1>
      </header>
      <main className="app-main">
        {saveFailed && (
          <p className="warning" role="alert">
            {t('storage.error')}
          </p>
        )}
        {tab === 'plan' && <PlanView brush={brush} onBrushChange={setBrush} />}
        {tab === 'shifts' && <TemplatesView onOpenTransfer={openTransfer} />}
        {tab === 'settings' && <SettingsView />}
      </main>
      <nav className="tabbar" aria-label={t('appName')}>
        {(['plan', 'shifts', 'settings'] as Tab[]).map((id) => (
          <button
            key={id}
            type="button"
            className="tab"
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => setTab(id)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={TAB_ICONS[id]} />
            </svg>
            <span>{t(`tab.${id}`)}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
