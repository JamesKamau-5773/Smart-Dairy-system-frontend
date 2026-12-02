import { hasRowsToShow } from '../../lib/listLoadState';
import { formatDate } from '../../lib/dateFormat';
import { getRelativeTime } from '../../lib/audit';
import { CardSkeletons, ListLoadNotices } from '../ui/ListLoadState';
import { commonCopy } from '../../i18n/common';

/**
 * The notifications as the backend sent them (unread first, then newest): its message, the date
 * it is about and how long ago it came. Presentational: the caller loads, marks and navigates.
 *
 * @param {object} props
 * @param {object[]} props.items GET /api/v1/notifications items, in the backend's order.
 * @param {number|null} props.unreadCount The backend's unread count.
 * @param {string} props.loadState getListLoadState of the query.
 * @param {boolean} props.canMark False while offline: reading still works, marking needs the server.
 */
export default function NotificationsList({
  items,
  unreadCount,
  loadState,
  error,
  onRetry,
  hasMore,
  onLoadMore,
  isLoadingMore,
  onSelect,
  onMarkAllRead,
  canMark,
  isMarking,
}) {
  const copy = commonCopy.notifications;
  const showRows = hasRowsToShow(loadState);

  return (
    <div className="space-y-4">
      {!canMark && <p role="status" className="text-meta text-ink-muted">{copy.offline}</p>}

      {showRows && items.length > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onMarkAllRead}
            disabled={!canMark || isMarking || !unreadCount}
            className="btn-secondary min-h-11 px-3 text-control disabled:opacity-50 sm:min-h-9"
          >
            {copy.markAllRead}
          </button>
        </div>
      )}

      {loadState !== 'ready' && <ListLoadNotices state={loadState} label={copy.listLabel} error={error} onRetry={onRetry} />}
      {loadState === 'loading' && <div aria-busy="true"><CardSkeletons rows={3} /></div>}
      {showRows && items.length === 0 && <p className="text-body text-ink-muted">{copy.empty}</p>}

      {showRows && items.length > 0 && (
        <ul className="divide-y divide-ink/10 rounded-lg border border-ink/10" aria-label={copy.title}>
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onSelect(item)}
                className={`block w-full px-4 py-3 text-left hover:bg-surface-raised ${item.read ? '' : 'bg-brand-50/60'}`}
              >
                <span className={`block text-body ${item.read ? 'text-ink' : 'text-body-strong text-ink-900'}`}>
                  {!item.read && <span className="sr-only">{copy.unread}: </span>}
                  {item.message}
                </span>
                <span className="mt-1 block text-meta text-ink-muted">
                  {item.related_date && <>{copy.relatedDate(formatDate(item.related_date))}<span aria-hidden="true"> · </span></>}
                  {getRelativeTime(item.created_at)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {showRows && hasMore && (
        <div className="flex justify-center">
          <button type="button" onClick={onLoadMore} disabled={isLoadingMore} className="btn-secondary min-h-11 px-3 text-control disabled:opacity-50 sm:min-h-9">
            {isLoadingMore ? copy.loadingMore : copy.loadMore}
          </button>
        </div>
      )}
    </div>
  );
}
