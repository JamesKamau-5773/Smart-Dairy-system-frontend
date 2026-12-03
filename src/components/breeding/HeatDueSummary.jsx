import { breedingCopy } from '../../i18n/breeding';
import { formatShortDate } from '../../lib/dateFormat';

/**
 * One heat alert's window in words, from the backend's fields: open now (until its end), or
 * expected from its start date in `days_until_start` days.
 * @param {{ item: { window_start: string, window_end: string, days_until_start: number, is_open: boolean }, className?: string }} props
 */
export default function HeatDueSummary({ item, className }) {
  const copy = breedingCopy.heatsDue;
  return (
    <p className={className}>
      {item.is_open
        ? copy.openUntil(formatShortDate(item.window_end))
        : copy.opensOn(formatShortDate(item.window_start), item.days_until_start)}
    </p>
  );
}
