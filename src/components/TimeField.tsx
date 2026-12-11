import type { TimeOfDay } from '../domain/types';
import { useI18n } from '../i18n';

const HOURS = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

/**
 * A 24-hour time picker. Native <input type="time"> follows the browser's locale, not the
 * app's language, and shows AM/PM in an English (US) browser.
 */
export function TimeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: TimeOfDay;
  onChange: (value: TimeOfDay) => void;
}) {
  const { t } = useI18n();
  const [hour, minute] = value.split(':');
  // Keep a minute that isn't on the 5-minute grid (e.g. from an imported shift list).
  const minutes = MINUTES.includes(minute) ? MINUTES : [...MINUTES, minute].sort();

  return (
    <fieldset className="field">
      <legend>{label}</legend>
      <div className="time-field">
        <select
          aria-label={`${label}: ${t('field.hour')}`}
          value={hour}
          onChange={(e) => onChange(`${e.target.value}:${minute}`)}
        >
          {HOURS.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
        <span aria-hidden="true">:</span>
        <select
          aria-label={`${label}: ${t('field.minute')}`}
          value={minute}
          onChange={(e) => onChange(`${hour}:${e.target.value}`)}
        >
          {minutes.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>
    </fieldset>
  );
}
