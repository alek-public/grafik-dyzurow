import { LANGS, useI18n } from '../i18n';
import { useAppState } from '../state';
import { ScheduleTransferCard } from './ScheduleTransferCard';
import { TransferCard } from './TransferCard';

export function SettingsView() {
  const { t, lang, setLang } = useI18n();
  const { dispatch } = useAppState();

  return (
    <div className="settings">
      <section className="card">
        <h3>{t('settings.language')}</h3>
        <div className="segmented" role="radiogroup" aria-label={t('settings.language')}>
          {LANGS.map((l) => (
            <button
              key={l.id}
              type="button"
              role="radio"
              aria-checked={lang === l.id}
              lang={l.id}
              onClick={() => setLang(l.id)}
            >
              {l.label}
            </button>
          ))}
        </div>
      </section>

      <section className="card prose">
        <h3>{t('settings.howTitle')}</h3>
        <p>{t('settings.how1')}</p>
        <p>{t('settings.how2')}</p>
        <p>{t('settings.how3')}</p>
        <h3>{t('settings.iosTitle')}</h3>
        <p>{t('settings.ios1')}</p>
        <p>{t('settings.ios2')}</p>
      </section>

      <TransferCard />
      <ScheduleTransferCard />

      <section className="card">
        <h3>{t('settings.data')}</h3>
        <p className="hint">{t('settings.dataNote')}</p>
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => {
            if (window.confirm(t('settings.confirmReset'))) dispatch({ type: 'reset', lang });
          }}
        >
          {t('settings.reset')}
        </button>
      </section>
    </div>
  );
}
