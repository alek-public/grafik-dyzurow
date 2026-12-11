import { useMemo, useState } from 'react';
import { isStale, totalHours } from '../domain/events';
import { textColorOn } from '../domain/defaults';
import { monthKey, monthWeeks, todayKey } from '../domain/time';
import type { Assignment, ShiftTemplate } from '../domain/types';
import { useI18n } from '../i18n';
import { useAppState } from '../state';
import { ExportPanel } from './ExportPanel';

export const ERASER = 'eraser';

/** `brush` lives in the app shell so the chosen shift survives switching tabs. */
export function PlanView({ brush, onBrushChange }: { brush: string | null; onBrushChange: (brush: string) => void }) {
  const { t, plural, formatNumber, locale } = useI18n();
  const { state, dispatch } = useAppState();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month0, setMonth0] = useState(now.getMonth());
  const activeBrush =
    brush === ERASER
      ? ERASER
      : brush && state.templates.some((tp) => tp.id === brush)
        ? brush
        : (state.templates[0]?.id ?? ERASER);

  const templates = useMemo(() => new Map(state.templates.map((tp) => [tp.id, tp])), [state.templates]);
  const prefix = monthKey(year, month0);
  const monthAssignments = useMemo(
    () => state.assignments.filter((a) => a.date.startsWith(prefix) && templates.has(a.templateId)),
    [state.assignments, prefix, templates],
  );
  const byDate = useMemo(() => {
    const map = new Map<string, Assignment[]>();
    for (const a of monthAssignments) map.set(a.date, [...(map.get(a.date) ?? []), a]);
    for (const list of map.values()) {
      list.sort((x, y) => templates.get(x.templateId)!.start.localeCompare(templates.get(y.templateId)!.start));
    }
    return map;
  }, [monthAssignments, templates]);

  const weekdayNames = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
    // 2024-01-01 was a Monday.
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2024, 0, 1 + i)).replace(/\.$/, ''));
  }, [locale]);
  const monthTitle = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
    new Date(year, month0, 1),
  );
  const dayLabel = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  const today = todayKey(now);

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month0 + delta, 1);
    setYear(d.getFullYear());
    setMonth0(d.getMonth());
  };

  const onDayTap = (date: string) => {
    const existing = byDate.get(date) ?? [];
    const removing =
      activeBrush === ERASER ? existing : existing.filter((a) => a.templateId === activeBrush);
    if (removing.some((a) => a.exportedAt) && !window.confirm(t('confirm.removeExported'))) return;
    if (activeBrush === ERASER) {
      if (existing.length) dispatch({ type: 'assignment/clearDay', date });
    } else {
      dispatch({ type: 'assignment/toggle', date, templateId: activeBrush });
    }
  };

  const counts = state.templates
    .map((tp) => ({ tp, n: monthAssignments.filter((a) => a.templateId === tp.id).length }))
    .filter((c) => c.n > 0);
  const hours = totalHours(monthAssignments, templates);

  return (
    <div className="plan">
      <div className="month-nav">
        <button type="button" className="icon-btn" onClick={() => shiftMonth(-1)} aria-label={t('month.prev')}>
          ‹
        </button>
        <h2 className="month-title">{monthTitle}</h2>
        <button type="button" className="icon-btn" onClick={() => shiftMonth(1)} aria-label={t('month.next')}>
          ›
        </button>
        {(year !== now.getFullYear() || month0 !== now.getMonth()) && (
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              setYear(now.getFullYear());
              setMonth0(now.getMonth());
            }}
          >
            {t('month.today')}
          </button>
        )}
      </div>

      {state.templates.length === 0 ? (
        <p className="notice">{t('palette.noTemplates')}</p>
      ) : (
        <div className="palette" role="radiogroup" aria-label={t('palette.label')}>
          {state.templates.map((tp) => (
            <PaletteChip key={tp.id} template={tp} active={activeBrush === tp.id} onSelect={() => onBrushChange(tp.id)} />
          ))}
          <button
            type="button"
            role="radio"
            aria-checked={activeBrush === ERASER}
            className="chip chip-eraser"
            onClick={() => onBrushChange(ERASER)}
          >
            ⌫ {t('palette.eraser')}
          </button>
        </div>
      )}
      <p className="hint">{t('palette.hint')}</p>

      <div className="month-grid">
        <div className="week weekdays" aria-hidden="true">
          {weekdayNames.map((name, i) => (
            <div key={name} className={i >= 5 ? 'weekend' : undefined}>
              {name}
            </div>
          ))}
        </div>
        {monthWeeks(year, month0).map((week, wi) => (
          <div className="week" key={wi}>
            {week.map((cell, ci) => {
              if (!cell) return <div key={ci} className="day day-empty" />;
              const list = byDate.get(cell.key) ?? [];
              const names = list
                .map((a) => {
                  const tp = templates.get(a.templateId)!;
                  const status = isStale(a, tp) ? t('day.stale') : a.exportedAt ? t('day.inCalendar') : '';
                  return status ? `${tp.name} (${status})` : tp.name;
                })
                .join(', ');
              return (
                <button
                  key={cell.key}
                  type="button"
                 
                  className={[
                    'day',
                    cell.weekday >= 5 && 'weekend',
                    cell.key === today && 'today',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => onDayTap(cell.key)}
                  aria-label={`${dayLabel.format(new Date(year, month0, cell.day))}${names ? `: ${names}` : ''}`}
                >
                  <span className="day-number">{cell.day}</span>
                  <span className="day-shifts">
                    {list.map((a) => {
                      const tp = templates.get(a.templateId)!;
                      const stale = isStale(a, tp);
                      return (
                        <span
                          key={a.id}
                          className={`badge${a.exportedAt ? ' badge-exported' : ''}${stale ? ' badge-stale' : ''}`}
                          style={{ background: tp.color, color: textColorOn(tp.color) }}
                          title={stale ? t('day.stale') : a.exportedAt ? t('day.inCalendar') : undefined}
                          aria-hidden="true"
                        >
                          {tp.code}
                          {a.exportedAt && <span className="badge-check">{stale ? '!' : '✓'}</span>}
                        </span>
                      );
                    })}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="summary">
        {counts.length === 0 ? (
          <span>{t('summary.empty')}</span>
        ) : (
          <>
            <strong>{plural('shifts', monthAssignments.length)}</strong>
            <span>· {t('summary.hours', { n: formatNumber(hours) })}</span>
            <span className="summary-breakdown">
              {counts.map(({ tp, n }) => (
                <span key={tp.id} className="summary-item">
                  <span className="dot" style={{ background: tp.color }} />
                  {tp.code} × {n}
                </span>
              ))}
            </span>
          </>
        )}
      </div>

      <ExportPanel monthAssignments={monthAssignments} templates={templates} month={prefix} />
    </div>
  );
}

function PaletteChip({
  template,
  active,
  onSelect,
}: {
  template: ShiftTemplate;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      aria-label={`${template.name}, ${template.start}–${template.end}`}
      className="chip"
      onClick={onSelect}
    >
      <span className="chip-code" style={{ background: template.color, color: textColorOn(template.color) }}>
        {template.code}
      </span>
      <span className="chip-text">
        <span className="chip-name">{template.name}</span>
        <span className="chip-time">
          {template.start}–{template.end}
        </span>
      </span>
    </button>
  );
}
