import { useState } from 'react';
import { REMINDER_OPTIONS, SHIFT_COLORS, newId, textColorOn } from '../domain/defaults';
import { eventSignature } from '../domain/events';
import { endsNextDay, isValidTime, nominalDurationMinutes } from '../domain/time';
import type { ShiftTemplate } from '../domain/types';
import { useI18n, type I18n } from '../i18n';
import { useAppState } from '../state';

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function reminderLabel(minutes: number | null, t: I18n['t']): string {
  if (minutes == null) return t('reminder.none');
  return minutes < 60 ? t('reminder.minutes', { n: minutes }) : t('reminder.hours', { n: minutes / 60 });
}

export function TemplatesView({ onOpenTransfer }: { onOpenTransfer: () => void }) {
  const { t } = useI18n();
  const { state, dispatch } = useAppState();
  const [editing, setEditing] = useState<ShiftTemplate | null>(null);

  const startNew = () =>
    setEditing({
      id: newId(),
      name: '',
      code: '',
      color: SHIFT_COLORS[state.templates.length % SHIFT_COLORS.length],
      start: '07:00',
      end: '19:00',
      reminderMinutes: null,
      location: '',
    });

  const remove = (tp: ShiftTemplate) => {
    const assigned = state.assignments.filter((a) => a.templateId === tp.id);
    const exported = assigned.filter((a) => a.exportedAt).length;
    let message = assigned.length
      ? t('templates.confirmDelete', { name: tp.name, n: assigned.length })
      : t('templates.confirmDeleteUnused', { name: tp.name });
    if (exported) message += ` ${t('templates.deleteExportedNote', { n: exported })}`;
    if (window.confirm(message)) dispatch({ type: 'template/delete', id: tp.id });
  };

  if (editing) {
    const isNew = !state.templates.some((tp) => tp.id === editing.id);
    const exportedDays = state.assignments.filter((a) => a.templateId === editing.id && a.exportedAt).length;
    return (
      <TemplateForm
        initial={editing}
        title={isNew ? t('templates.newTitle') : t('templates.editTitle')}
        exportedDays={exportedDays}
        takenCodes={state.templates.filter((tp) => tp.id !== editing.id).map((tp) => tp.code.toUpperCase())}
        onCancel={() => setEditing(null)}
        onSave={(template) => {
          dispatch({ type: 'template/save', template });
          setEditing(null);
        }}
      />
    );
  }

  return (
    <div className="templates">
      <div className="section-head">
        <h2>{t('templates.title')}</h2>
        <button type="button" className="btn btn-primary" onClick={startNew}>
          + {t('templates.add')}
        </button>
      </div>
      {state.templates.length === 0 && <p className="notice">{t('templates.empty')}</p>}
      <ul className="template-list">
        {state.templates.map((tp) => (
          <li key={tp.id} className="card template-item">
            <span className="chip-code chip-code-lg" style={{ background: tp.color, color: textColorOn(tp.color) }}>
              {tp.code}
            </span>
            <div className="template-info">
              <strong>{tp.name}</strong>
              <span>
                {tp.start}–{tp.end}
                {endsNextDay(tp.start, tp.end) && ` (${t('field.nextDay')})`} ·{' '}
                {formatDuration(nominalDurationMinutes(tp.start, tp.end))}
              </span>
              {(tp.reminderMinutes != null || tp.location) && (
                <span className="muted">
                  {tp.reminderMinutes != null && `⏰ ${reminderLabel(tp.reminderMinutes, t)}`}
                  {tp.reminderMinutes != null && tp.location && ' · '}
                  {tp.location && `📍 ${tp.location}`}
                </span>
              )}
            </div>
            <div className="template-actions">
              <button type="button" className="link-btn" onClick={() => setEditing(tp)}>
                {t('templates.edit')}
              </button>
              <button type="button" className="link-btn danger" onClick={() => remove(tp)}>
                {t('templates.delete')}
              </button>
            </div>
          </li>
        ))}
      </ul>
      <p className="hint transfer-pointer">
        {t('templates.transferHint')}{' '}
        <button type="button" className="link-btn inline" onClick={onOpenTransfer}>
          {t('templates.transferLink')}
        </button>
      </p>
    </div>
  );
}

function TemplateForm({
  initial,
  title,
  exportedDays,
  takenCodes,
  onSave,
  onCancel,
}: {
  initial: ShiftTemplate;
  title: string;
  exportedDays: number;
  takenCodes: string[];
  onSave: (template: ShiftTemplate) => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const [draft, setDraft] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const set = <K extends keyof ShiftTemplate>(key: K, value: ShiftTemplate[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const codeTaken = takenCodes.includes(draft.code.trim().toUpperCase());
  const errors = {
    name: !draft.name.trim(),
    code: !draft.code.trim() || codeTaken,
    start: !isValidTime(draft.start),
    end: !isValidTime(draft.end),
  };
  const valid = !Object.values(errors).some(Boolean);
  const timesValid = !errors.start && !errors.end;
  const calendarChanged = eventSignature(draft) !== eventSignature(initial);

  return (
    <form
      className="card template-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
        if (valid) onSave({ ...draft, name: draft.name.trim(), code: draft.code.trim(), location: draft.location.trim() });
      }}
    >
      <h2>{title}</h2>

      <label className="field">
        <span>{t('field.name')}</span>
        <input
          value={draft.name}
          onChange={(e) => set('name', e.target.value)}
          aria-invalid={submitted && errors.name}
          autoFocus
        />
        {submitted && errors.name && <small className="error">{t('field.required')}</small>}
      </label>

      <label className="field">
        <span>{t('field.code')}</span>
        <input
          value={draft.code}
          maxLength={3}
          onChange={(e) => set('code', e.target.value.toUpperCase())}
          aria-invalid={submitted && errors.code}
          className="input-short"
        />
        <small>{t('field.codeHint')}</small>
        {submitted && errors.code && (
          <small className="error">{codeTaken ? t('field.codeTaken') : t('field.required')}</small>
        )}
      </label>

      <fieldset className="field">
        <legend>{t('field.color')}</legend>
        <div className="swatches">
          {SHIFT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className="swatch"
              style={{ background: c }}
              aria-pressed={draft.color === c}
              aria-label={c}
              onClick={() => set('color', c)}
            />
          ))}
        </div>
      </fieldset>

      <div className="row">
        <label className="field">
          <span>{t('field.start')}</span>
          <input
            type="time"
            value={draft.start}
            onChange={(e) => set('start', e.target.value)}
            aria-invalid={submitted && errors.start}
            required
          />
          {submitted && errors.start && <small className="error">{t('field.invalidTime')}</small>}
        </label>
        <label className="field">
          <span>{t('field.end')}</span>
          <input
            type="time"
            value={draft.end}
            onChange={(e) => set('end', e.target.value)}
            aria-invalid={submitted && errors.end}
            required
          />
          {submitted && errors.end && <small className="error">{t('field.invalidTime')}</small>}
        </label>
      </div>
      {timesValid && (
        <p className="hint">
          {t('field.duration', { n: formatDuration(nominalDurationMinutes(draft.start, draft.end)) })}
          {endsNextDay(draft.start, draft.end) && ` · ${t('field.end')} ${t('field.nextDay')}`}
        </p>
      )}

      <label className="field">
        <span>{t('field.reminder')}</span>
        <select
          value={draft.reminderMinutes ?? ''}
          onChange={(e) => set('reminderMinutes', e.target.value === '' ? null : Number(e.target.value))}
        >
          {(REMINDER_OPTIONS.includes(draft.reminderMinutes)
            ? REMINDER_OPTIONS
            : [...REMINDER_OPTIONS, draft.reminderMinutes]
          ).map((m) => (
            <option key={m ?? 'none'} value={m ?? ''}>
              {reminderLabel(m, t)}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>{t('field.location')}</span>
        <input value={draft.location} onChange={(e) => set('location', e.target.value)} />
      </label>

      {exportedDays > 0 && calendarChanged && (
        <p className="warning">{t('templates.editedExported', { n: exportedDays })}</p>
      )}

      <div className="row row-end">
        <button type="button" className="btn" onClick={onCancel}>
          {t('templates.cancel')}
        </button>
        <button type="submit" className="btn btn-primary">
          {t('templates.save')}
        </button>
      </div>
    </form>
  );
}
