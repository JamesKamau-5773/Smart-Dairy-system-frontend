import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Bell } from 'lucide-react';
import SlidePanel from '../ui/SlidePanel';
import NotificationsList from './NotificationsList';
import { useNotifications } from '../../hooks/useNotifications';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { getListLoadState } from '../../lib/listLoadState';
import { notificationPath } from '../../lib/notificationTarget';
import { getApiErrorMessage } from '../../lib/backendApi';
import { commonCopy } from '../../i18n/common';

/**
 * The header's notifications entry: a bell with the backend's unread count, opening the list in
 * the side panel. Rendered only for users with `notifications.view` (the Header decides).
 */
export default function NotificationsButton() {
  const copy = commonCopy.notifications;
  const navigate = useNavigate();
  const online = useOnlineStatus();
  const [open, setOpen] = useState(false);
  const notifications = useNotifications();
  const { unreadCount } = notifications;

  const markFailed = (error) => toast.error(getApiErrorMessage(error, copy.markFailed));

  const handleSelect = (item) => {
    // Marking read needs the server; offline the record still opens.
    if (!item.read && online) notifications.markRead(item.id).catch(markFailed);
    const path = notificationPath(item);
    if (path) {
      setOpen(false);
      navigate(path);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={copy.open(unreadCount)}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-button border border-ink/20 bg-surface text-ink hover:border-brand-400 hover:bg-brand-50"
      >
        <Bell size={18} aria-hidden="true" />
        {unreadCount > 0 && (
          <span aria-hidden="true" className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-badge text-white tabular-nums">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>
      <SlidePanel isOpen={open} onClose={() => setOpen(false)} title={copy.title}>
        <NotificationsList
          items={notifications.items}
          unreadCount={unreadCount}
          loadState={getListLoadState(notifications.query)}
          error={notifications.query.error}
          onRetry={() => notifications.query.refetch()}
          hasMore={notifications.hasMore}
          onLoadMore={notifications.loadMore}
          isLoadingMore={notifications.isLoadingMore}
          onSelect={handleSelect}
          onMarkAllRead={() => notifications.markAllRead().catch(markFailed)}
          canMark={online}
          isMarking={notifications.isMarking}
        />
      </SlidePanel>
    </>
  );
}
