import { useMemo, useRef, useState } from 'react';
import { isIOS } from '../calendar/icsProvider';
import { textColorOn } from '../domain/defaults';
import { eventSignature } from '../domain/events';
import { todayKey } from '../domain/time';
import {
  parseTransfer,
  planImport,
  serializeTemplates,
  TRANSFER_MIME,
  TransferError,
  type ImportPlan,
} from '../domain/transfer';
import type { ShiftTemplate } from '../domain/types';
import { useI18n } from '../i18n';
import { canShareFile, downloadFile, shareFile } from '../platform/files';
import { useAppState } from '../state';

type Status = { kind: 'error' | 'success'; text: string } | null;

/**
 * Moves shift definitions between devices through a .json file. Deliberately kept in Settings
 * and worded apart from the calendar file (.ics), which is the everyday action.
 */
export function TransferCard() {
  const { t, plural } = useI18n();
  const { state, dispatch } = useAppState();
  const input = useRef<HTMLInputElement>(null);
  const [incoming, setIncoming] = useState<ShiftTemplate[] | null>(null);
  const [status, setStatus] = useState<Status>(null);
  const [removeMissing, setRemoveMissing] = useState(false);

  const plan: ImportPlan | null = useMemo(
    () => incoming && planImport(state.templates, incoming),
    [incoming, state.templates],
  );
  const daysOf = (templates: ShiftTemplate[]) => {
    const ids = new Set(templates.map((tp) => tp.id));
    return state.assignments.filter((a) => ids.has(a.templateId));
  };
  const missingDays = plan ? daysOf(plan.missing) : [];
  const missingExported = missingDays.filter((a) => a.exportedAt).length;
  const removing = removeMissing && (plan?.missing.length ?? 0) > 0;
  const hasWork = !!plan && plan.added.length + plan.updated.length + (removing ? plan.missing.length : 0) > 0;
  const staleAfterImport =
    plan?.updated.some(
      ({ before, after }) =>
        eventSignature(before) !== eventSignature(after) &&
        state.assignments.some((a) => a.templateId === before.id && a.exportedAt),
    ) ?? false;

  async function save() {
    setStatus(null);
    const fileName = `${t('transfer.fileName', { date: todayKey() })}.json`;
    if (!(await saveJsonFile(fileName, serializeTemplates(state.templates), t('transfer.title')))) {
      setStatus({ kind: 'error', text: t('transfer.saveError') });
    }
  }

  async function read(file: File) {
    setStatus(null);
    setIncoming(null);
    try {
      const templates = parseTransfer(await file.text());
      // Default to an exact copy only when that can't clear any planned day.
      const missing = planImport(state.templates, templates).missing;
      setRemoveMissing(daysOf(missing).length === 0);
      setIncoming(templates);
    } catch (err) {
      setStatus({
        kind: 'error',
        text: err instanceof TransferError ? t(`transfer.error.${err.code}`) : t('transfer.error.read'),
      });
    }
  }

  function apply() {
    if (!incoming || !plan) return;
    dispatch({ type: 'template/import', templates: incoming, removeMissing: removing });
    setStatus({
      kind: 'success',
      text: t('transfer.done', {
        added: plan.added.length,
        updated: plan.updated.length,
        removed: removing ? plan.missing.length : 0,
      }),
    });
    setIncoming(null);
  }

  return (
    <section className="card transfer" aria-labelledby="transfer-title">
      <h3 id="transfer-title" tabIndex={-1}>{t('transfer.title')}</h3>
      <p className="hint">{t('transfer.intro')}</p>
      <p className="hint">{t('transfer.scope')}</p>

      <div className="transfer-actions">
        <button type="button" className="btn" onClick={save} disabled={state.templates.length === 0}>
          {t('transfer.save')}
        </button>
        <button type="button" className="btn" onClick={() => input.current?.click()}>
          {t('transfer.load')}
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
            <strong>{t('transfer.preview', { shifts: plural('shifts', incoming!.length) })}</strong>
          </p>
          <PlanGroup label={t('transfer.added')} items={plan.added} />
          {plan.updated.length > 0 && (
            <div className="transfer-group">
              <span className="muted">{t('transfer.updated')}</span>
              <ul>
                {plan.updated.map(({ before, after }) => (
                  <li key={before.id} className="transfer-replace">
                    <ShiftLine tp={before} className="transfer-before" />
                    <span aria-hidden="true">→</span>
                    <ShiftLine tp={after} />
                  </li>
                ))}
              </ul>
            </div>
          )}
          <PlanGroup label={t('transfer.unchanged')} items={plan.unchanged} />
          <PlanGroup label={t('transfer.missing')} items={plan.missing} />
          {plan.missing.length > 0 && (
            <label className="check">
              <input type="checkbox" checked={removeMissing} onChange={(e) => setRemoveMissing(e.target.checked)} />
              <span>{t('transfer.removeMissing')}</span>
            </label>
          )}
          {removing && missingDays.length > 0 && (
            <p className="warning">
              {t('transfer.removeMissingDays', { n: missingDays.length })}
              {missingExported > 0 && ` ${t('templates.deleteExportedNote', { n: missingExported })}`}
            </p>
          )}
          {!hasWork ? (
            <p className="hint">{t('transfer.nothingToDo')}</p>
          ) : (
            !removing && <p className="hint">{t('transfer.keepNote')}</p>
          )}
          {staleAfterImport && <p className="warning">{t('transfer.staleNote')}</p>}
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

/** Shares the file on iPhone (Save to Files, AirDrop, Mail), downloads it elsewhere. False if both failed. */
export async function saveJsonFile(fileName: string, json: string, title: string): Promise<boolean> {
  try {
    // Downloads are unreliable in a Home Screen app on iPhone.
    if (isIOS() && canShareFile(fileName, TRANSFER_MIME)) {
      await shareFile(fileName, json, TRANSFER_MIME, title);
      return true;
    }
  } catch {
    // Sharing failed for a reason other than the user closing the sheet: download instead.
  }
  try {
    downloadFile(fileName, json, TRANSFER_MIME);
    return true;
  } catch {
    return false;
  }
}

export function ShiftLine({ tp, className }: { tp: ShiftTemplate; className?: string }) {
  return (
    <span className={`transfer-shift ${className ?? ''}`}>
      <span className="chip-code" style={{ background: tp.color, color: textColorOn(tp.color) }}>
        {tp.code}
      </span>
      {tp.name} · {tp.start}–{tp.end}
    </span>
  );
}

function PlanGroup({ label, items }: { label: string; items: ShiftTemplate[] }) {
  if (items.length === 0) return null;
  return (
    <div className="transfer-group">
      <span className="muted">{label}</span>
      <ul>
        {items.map((tp) => (
          <li key={tp.id}>
            <ShiftLine tp={tp} />
          </li>
        ))}
      </ul>
    </div>
  );
}
