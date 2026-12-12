import { useState } from 'react';
import {
  IcsFileProvider,
  canShareFiles,
  isIOS,
  preferredDelivery,
  type IcsDelivery,
} from '../calendar/icsProvider';
import { assignmentToEvent } from '../domain/events';
import type { Assignment, ShiftTemplate } from '../domain/types';
import { useI18n } from '../i18n';
import { useAppState } from '../state';

type Scope = 'new' | 'all';

/** The hint describes what the main button actually does on this device. */
const BUTTON_LABELS = {
  open: 'export.buttonOpen',
  share: 'export.buttonShare',
  download: 'export.buttonDownload',
} as const;

const HINTS = {
  open: 'export.hintOpen',
  share: 'export.hintShare',
  download: 'export.hintDesktop',
  'download-ios': 'export.hintDownloadIos',
} as const;

export function ExportPanel({
  monthAssignments,
  templates,
  month,
}: {
  monthAssignments: Assignment[];
  templates: Map<string, ShiftTemplate>;
  month: string;
}) {
  const { t, plural, locale } = useI18n();
  const { state, dispatch } = useAppState();
  const [year, monthNumber] = month.split('-').map(Number);
  const monthTitle = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
    new Date(year, monthNumber - 1, 1),
  );
  const [scope, setScope] = useState<Scope>('new');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  const fresh = monthAssignments.filter((a) => !a.exportedAt);
  const selected = scope === 'new' ? fresh : monthAssignments;
  const exportedCount = monthAssignments.length - fresh.length;
  const preferred = preferredDelivery();
  const shareable = canShareFiles();

  const run = async (delivery: IcsDelivery) => {
    if (!selected.length || busy) return;
    setError(false);
    setBusy(true);
    const events = selected
      .map((a) => assignmentToEvent(a, templates.get(a.templateId)!))
      .sort((x, y) => x.start.getTime() - y.start.getTime());
    // Recorded before handing off: opening the file may navigate away from the app. An earlier
    // unconfirmed export is merged in, so a cancelled attempt puts that one back, not nothing.
    const previous = state.pendingExport;
    dispatch({ type: 'export/start', assignmentIds: selected.map((a) => a.id) });
    try {
      const result = await new IcsFileProvider(delivery).addEvents(events, {
        name: t('export.fileName', { month }),
      });
      if (result.kind === 'cancelled') dispatch({ type: 'export/restore', pending: previous });
    } catch {
      dispatch({ type: 'export/restore', pending: previous });
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card export" aria-labelledby="export-title">
      <h3 id="export-title">{t('export.title')}</h3>

      {state.pendingExport && (
        <div className="pending" role="status">
          <p>
            <strong>{t('pending.question')}</strong>
            <br />
            {t('pending.count', { shifts: plural('shifts', state.pendingExport.assignmentIds.length) })}
            <br />
            {t('pending.detail')}
          </p>
          <div className="row">
            <button type="button" className="btn btn-primary" onClick={() => dispatch({ type: 'export/confirm' })}>
              {t('pending.yes')}
            </button>
            <button type="button" className="btn" onClick={() => dispatch({ type: 'export/dismiss' })}>
              {t('pending.no')}
            </button>
          </div>
        </div>
      )}

      {monthAssignments.length === 0 ? (
        <p className="hint">{t('export.empty')}</p>
      ) : (
        <>
          <p className="export-month" id="export-month">
            {t('export.monthLabel', { month: monthTitle })}
          </p>
          <div className="segmented" role="radiogroup" aria-labelledby="export-month">
            {(['new', 'all'] as Scope[]).map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={scope === s}
                onClick={() => setScope(s)}
              >
                {s === 'new'
                  ? t('export.scopeNew', { n: fresh.length })
                  : t('export.scopeAll', { n: monthAssignments.length })}
              </button>
            ))}
          </div>

          {scope === 'new' && fresh.length === 0 && <p className="hint">{t('export.nothingNew')}</p>}
          {scope === 'all' && exportedCount > 0 && <p className="warning">{t('export.duplicates')}</p>}

          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={!selected.length || busy}
            onClick={() => run(preferred)}
          >
            {t(BUTTON_LABELS[preferred])}
          </button>
          <div className="row row-center">
            {preferred !== 'download' && (
              <button type="button" className="link-btn" disabled={!selected.length} onClick={() => run('download')}>
                {t('export.download')}
              </button>
            )}
            {shareable && preferred !== 'share' && (
              <button type="button" className="link-btn" disabled={!selected.length} onClick={() => run('share')}>
                {t('export.share')}
              </button>
            )}
          </div>
          {error && <p className="warning">{t('export.error')}</p>}
          <p className="hint">{t(HINTS[preferred === 'download' && isIOS() ? 'download-ios' : preferred])}</p>
        </>
      )}
    </section>
  );
}
