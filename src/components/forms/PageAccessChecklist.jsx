import { useAuth } from '../../contexts/AuthContext';
import { pageAccessOptions } from '../../lib/staffOnboarding';

/**
 * The pages a staff login may open, as checkboxes: every page the backend names (`page_keys`, in
 * its order), labelled in the current language. `value` is the chosen page keys.
 */
export default function PageAccessChecklist({ value, onChange }) {
  const { currentUser } = useAuth();
  const toggle = (key, checked) => onChange(checked ? [...value, key] : value.filter((entry) => entry !== key));
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {pageAccessOptions(currentUser).map(({ key, label }) => (
        <label key={key} className="flex items-center gap-2 text-field-label text-ink-muted">
          <input type="checkbox" checked={value.includes(key)} onChange={(event) => toggle(key, event.target.checked)} />
          {label}
        </label>
      ))}
    </div>
  );
}
