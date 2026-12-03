// Where a notification leads, by the record the backend names on it. There is no page for one
// breeding record, so a record's notification opens the Breeding Hub, where its check is done;
// a notification about a cow only opens that cow's record.

/** The app path for a notification (GET /api/v1/notifications item), or null when it names nothing. */
export function notificationPath(notification) {
  if (notification?.breeding_log_id != null) return '/operations/breeding';
  if (notification?.cow_id != null) return `/operations/animal/${encodeURIComponent(notification.cow_id)}`;
  return null;
}
