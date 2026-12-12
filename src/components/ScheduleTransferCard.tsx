import { useMemo, useRef, useState } from 'react';
import {
  parseSchedule,
  planScheduleImport,
  serializeSchedule,
  type ScheduleData,
  type ScheduleImportPlan,
} from '../domain/scheduleTransfer';
import { todayKey } from '../domain/time';
import { TransferError } from '../domain/transfer';
import { useI18n } from '../i18n';
import { useAppState } from '../state';
import { saveJsonFile, ShiftLine } from './TransferCard';

type Status = { kind: 'error' | 'success'; text: string } | null;

/** Moves the planned days between devices through a .json file, next to the shift list's card. */
export function ScheduleTransferCard() {
  const { t, plural, locale } = useI18n();
  const { state, dispatch } = useAppState();
  const input = useRef<HTMLInputElement>(null);
  const [incoming, setIncoming] = useState<ScheduleData | null>(null);
  const [status, setStatus] = useState<Status>(null);
  const [removeMissing, setRemoveMissing] = useState(false);

  const plan: ScheduleImportPlan | null = useMemo(
    () => incoming && planScheduleImport(state.templates, state.assignments, incoming),
    [incoming, state.templates, state.assignments],
  );
  const removing = removeMissing && (plan?.missing.length ?? 0) > 0;
  const replacedExported = plan ? plan.replaced.filter((a) => a.exportedAt).length : 0;
  const missingExported = plan ? plan.missing.filter((a) => a.exportedAt).length : 0;
  const hasWork =
    !!plan &&
    (plan.addedDates.length + plan.changedDates.length + plan.addedTemplates.length + plan.stampsUpdated > 0 ||
      removing);

  const formatDate = (key: string) => {
    const [y, m, d] = key.split('-').map(Number);
    return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(
      new Date(y, m - 1, d),
    );
  };
  const fileDates = incoming ? [...new Set(incoming.days.map((d) => d.date))].sort() : [];

  async function save() {
    setStatus(null);
    const fileName = `${t('schedule.fileName', { date: todayKey() })}.json`;
    const json = serializeSchedule(state.templates, state.assignments);
    if (!(await saveJsonFile(fileName, json, t('schedule.title')))) {
      setStatus({ kind: 'error', text: t('transfer.saveError') });
    }
  }

  async function read(file: File) {
    setStatus(null);
    setIncoming(null);
    setRemoveMissing(false);
    try {
      setIncoming(parseSchedule(await file.text()));
    } catch (err) {
      setStatus({
        kind: 'error',
        text: err instanceof TransferError ? t(`transfer.error.${err.code}`) : t('transfer.error.read'),
      });
    }
  }

  function apply() {
    if (!incoming || !plan) return;
    dispatch({ type: 'schedule/import', file: incoming, removeMissing: removing });
    const done = t('schedule.done', {
      added: plan.addedDates.length,
      changed: plan.changedDates.length,
      removed: removing ? plan.missingDates.length : 0,
    });
    setStatus({
      kind: 'success',
      text: plan.stampsUpdated > 0 ? `${done} ${t('schedule.doneStamps', { n: plan.stampsUpdated })}` : done,
    });
    setIncoming(null);
  }

  return (
    <section className="card transfer" aria-labelledby="schedule-transfer-title">
      <h3 id="schedule-transfer-title">{t('schedule.title')}</h3>
      <p className="hint">{t('schedule.intro')}</p>

      <div className="transfer-actions">
        <button type="button" className="btn" onClick={save} disabled={state.assignments.length === 0}>
          {t('schedule.save')}
        </button>
        <button type="button" className="btn" onClick={() => input.current?.click()}>
          {t('schedule.load')}
        </button>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void read(file);
          }}
        />
      </div>

      {status && (
        <p className={status.kind === 'error' ? 'warning' : 'notice'} role={status.kind === 'error' ? 'alert' : 'status'}>
          {status.text}
        </p>
      )}

      {plan && (
        <div className="transfer-preview" role="region" aria-label={t('transfer.previewLabel')}>
          <p>
            <strong>
              {t('schedule.preview', {
                days: plural('days', fileDates.length),
                from: formatDate(fileDates[0]),
                to: formatDate(fileDates[fileDates.length - 1]),
              })}
            </strong>
          </p>
          <ul className="transfer-counts">
            {plan.addedDates.length > 0 && <li>{t('schedule.added', { n: plan.addedDates.length })}</li>}
            {plan.changedDates.length > 0 && <li>{t('schedule.changed', { n: plan.changedDates.length })}</li>}
            {plan.unchangedDates.length > 0 && <li>{t('schedule.unchanged', { n: plan.unchangedDates.length })}</li>}
            {plan.stampsUpdated > 0 && <li>{t('schedule.stamps', { n: plan.stampsUpdated })}</li>}
          </ul>
          {replacedExported > 0 && <p className="warning">{t('schedule.replacedExported', { n: replacedExported })}</p>}

          {plan.addedTemplates.length > 0 && (
            <div className="transfer-group">
              <span className="muted">{t('schedule.addedShifts')}</span>
              <ul>
                {plan.addedTemplates.map((tp) => (
                  <li key={tp.id}>
                    <ShiftLine tp={tp} />
                  </li>
                ))}
              </ul>
            </div>
          )}
          {plan.differing.length > 0 && (
            <div className="transfer-group">
              <span className="muted">{t('schedule.differing')}</span>
              <ul>
                {plan.differing.map(({ local, file }) => (
                  <li key={local.id} className="transfer-replace">
                    <ShiftLine tp={file} className="transfer-before" />
                    <span aria-hidden="true">→</span>
                    <ShiftLine tp={local} />
                  </li>
                ))}
              </ul>
              {plan.becomeStale > 0 && <p className="warning">{t('schedule.becomeStale', { n: plan.becomeStale })}</p>}
            </div>
          )}

          {plan.missingDates.length > 0 && (
            <>
              <p>{t('schedule.missing', { n: plan.missingDates.length })}</p>
              <label className="check">
                <input type="checkbox" checked={removeMissing} onChange={(e) => setRemoveMissing(e.target.checked)} />
                <span>{t('schedule.removeMissing')}</span>
              </label>
              {removing && missingExported > 0 && (
                <p className="warning">{t('templates.deleteExportedNote', { n: missingExported })}</p>
              )}
            </>
          )}

          {!hasWork ? (
            <p className="hint">{t('schedule.nothingToDo')}</p>
          ) : (
            !removing && plan.missingDates.length > 0 && <p className="hint">{t('schedule.keepNote')}</p>
          )}
          <div className="row row-end">
            <button type="button" className="btn" onClick={() => setIncoming(null)}>
              {t('templates.cancel')}
            </button>
            {hasWork && (
              <button type="button" className="btn btn-primary" onClick={apply}>
                {t('transfer.confirm')}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
