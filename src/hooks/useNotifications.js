import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationsApi } from '../lib/backendApi';
import { useTenant } from './useTenant';

const PER_PAGE = 20;
/** How often the unread count is refreshed while the app is open (and on window focus). */
export const NOTIFICATIONS_REFRESH_MS = 5 * 60 * 1000;

export const notificationsQueryKey = (tenantId, farmId) => ['notifications', tenantId, farmId];

const nextPage = (lastPage) => {
  const meta = lastPage?.meta;
  return meta && Number(meta.page) < Number(meta.pages) ? Number(meta.page) + 1 : undefined;
};

// The pages as the backend sent them, with what a read request changed: one item's read state
// (or every item's), and the backend's new unread count. The order stays as sent.
const applyRead = (data, { id = null, read_at: readAt = null, unread_count: unreadCount }) => (data ? {
  ...data,
  pages: data.pages.map((page) => ({
    ...page,
    unread_count: unreadCount ?? page?.unread_count ?? null,
    items: (page?.items ?? []).map((item) => (id === null || item.id === id
      ? { ...item, read: true, read_at: item.read_at ?? readAt }
      : item)),
  })),
} : data);

/**
 * The signed-in user's notifications (GET /api/v1/notifications), page by page ("Load more"),
 * unread first then newest as the backend orders them, with its unread count. Refreshed on
 * window focus and every five minutes; kept on this phone for offline reading.
 *
 * @param {{ enabled?: boolean }} options Off for users without `notifications.view`.
 */
export function useNotifications({ enabled = true } = {}) {
  const { tenantId, farmId } = useTenant();
  const queryClient = useQueryClient();
  const queryKey = notificationsQueryKey(tenantId, farmId);

  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => notificationsApi.list({ page: pageParam, perPage: PER_PAGE }),
    initialPageParam: 1,
    getNextPageParam: nextPage,
    enabled: enabled && !!farmId,
    refetchOnWindowFocus: true,
    refetchInterval: NOTIFICATIONS_REFRESH_MS,
  });

  const pages = query.data?.pages ?? [];
  const items = pages.flatMap((page) => (Array.isArray(page?.items) ? page.items : []));
  // The most recently fetched page carries the backend's latest count.
  const lastPage = pages[pages.length - 1];
  const unreadCount = typeof lastPage?.unread_count === 'number' ? lastPage.unread_count : null;

  const markRead = useMutation({
    mutationFn: (notificationId) => notificationsApi.markRead(notificationId),
    onSuccess: (result) => queryClient.setQueryData(queryKey, (data) => applyRead(data, result ?? {})),
  });
  const markAllRead = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: (result) => queryClient.setQueryData(queryKey, (data) => applyRead(data, { ...result, id: null })),
  });

  return {
    query,
    items,
    unreadCount,
    hasMore: Boolean(query.hasNextPage),
    loadMore: () => query.fetchNextPage(),
    isLoadingMore: query.isFetchingNextPage,
    markRead: markRead.mutateAsync,
    markAllRead: markAllRead.mutateAsync,
    isMarking: markRead.isPending || markAllRead.isPending,
  };
}
