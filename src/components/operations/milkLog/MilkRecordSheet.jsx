import { Link } from 'react-router-dom';
import BottomSheet from '../../ui/BottomSheet';
import VsAverageText from './VsAverageText';

function DetailList({ details }) {
  return (
    <dl className="divide-y divide-ink-100">
      {details.map(({ key, label, value, icon: Icon }) => (
        <div key={key} className="flex items-center justify-between gap-4 py-3">
          <dt className="text-body text-ink-500">{label}</dt>
          <dd className="m-0 flex min-w-0 items-center gap-1.5 text-right text-body text-ink-900">
            {Icon && <Icon size={14} className="shrink-0 text-ink-600" aria-hidden="true" />}
            {/* Wraps rather than cuts off: the sheet is where a long name is read in full. */}
            <span className="min-w-0 break-words">{value}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * A cow's milk for one farm day as a bottom sheet (phones, BR-034): the day's total against the
 * cow's average, the day's details, then one section per recorded session with its details and
 * its actions (edit, verify, delete act on that session's record). Focus stays inside while
 * open; Escape, the backdrop or ✕ close it, and focus goes back to the row that opened it.
 * Presentational: every value and action comes in as props.
 *
 * details:  [{ key, label, value, icon? }]
 * sections: [{ key, title, details, actions: [{ key, label, onClick, primary? }], destructiveAction? }]
 * links:    [{ key, label, to }]  (e.g. the cow's milk history)
 */
export default function MilkRecordSheet({
  open,
  onClose,
  labels,
  title,
  subtitle,
  litres,
  vsAvg,
  significantDrop,
  averageText,
  details = [],
  sections = [],
  links = [],
}) {
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={title}
      titleClassName="text-section-title text-brand"
      header={<p className="m-0 mt-0.5 text-meta text-ink-500">{subtitle}</p>}
      closeLabel={labels.close}
    >
      <div className="mx-4 mt-4 flex items-end justify-between gap-3 rounded-card border border-ink-200 bg-ink-50 p-4">
        <div className="min-w-0">
          <p className="m-0 text-stat-label text-ink-500">{labels.yield}</p>
          <p className="m-0 mt-1 text-record-figure-lg text-brand">{litres}</p>
        </div>
        <div className="shrink-0 text-right">
          <VsAverageText vsAvg={vsAvg} significantDrop={significantDrop} tone="text-ink-900" className="block text-record-figure" />
          {averageText && <p className="m-0 mt-0.5 text-meta text-ink-500">{averageText}</p>}
        </div>
      </div>

      <div className="mx-4 mt-2">
        <DetailList details={details} />
      </div>

      {sections.map((section) => (
        <section key={section.key} aria-label={section.title} className="mx-4 mt-3 border-t border-ink-200 pt-3">
          <h3 className="m-0 text-body-strong text-ink-900">{section.title}</h3>
          <DetailList details={section.details} />
          <div className="mt-2 space-y-2">
            {section.actions.map((action) => (
              <button key={action.key} type="button" onClick={action.onClick} className={`${action.primary ? 'btn-command' : 'btn-secondary'} w-full`}>
                {action.label}
              </button>
            ))}
            {section.destructiveAction && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={section.destructiveAction.onClick}
                  className="inline-flex min-h-11 items-center px-2 text-body text-ink-600 underline underline-offset-2 hover:text-ink-900"
                >
                  {section.destructiveAction.label}
                </button>
              </div>
            )}
          </div>
        </section>
      ))}

      {links.length > 0 && (
        <div className="mx-4 mt-3 space-y-2 border-t border-ink-200 pt-3">
          {links.map((link) => (
            <Link key={link.key} to={link.to} className="btn-secondary flex w-full items-center justify-center">{link.label}</Link>
          ))}
        </div>
      )}
    </BottomSheet>
  );
}
