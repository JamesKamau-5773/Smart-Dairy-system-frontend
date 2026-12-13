import { milkCopy as copy } from '../../i18n/milk';
import { FORM_SESSIONS } from '../../lib/milkingSessions';

/**
 * Morning / Midday / Evening as one row of toggle buttons, shared by the milk forms.
 * `id` names the label (and the error, via `describedBy` props from fieldErrorProps).
 */
export default function SessionPicker({ id, value, onChange, groupProps = {} }) {
  return (
    <>
      <span id={id} className="block text-field-label text-ink-muted">{copy.session}</span>
      <div role="group" aria-labelledby={id} {...groupProps} className="grid grid-cols-3 gap-1 rounded-xl border-2 border-ink/10 bg-white p-1">
        {FORM_SESSIONS.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={value === s}
            onClick={() => onChange(s)}
            className={`min-w-0 truncate rounded-lg px-1 py-2.5 text-control transition-colors ${
              value === s ? 'bg-brand text-surface' : 'text-ink-muted hover:bg-ink/5 hover:text-ink'
            }`}
          >
            {copy.sessions[s]}
          </button>
        ))}
      </div>
    </>
  );
}
