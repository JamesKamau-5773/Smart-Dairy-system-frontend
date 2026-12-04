// The app shell's banners (demo, subscription, offline, phone) report how serious their notice is;
// the banner stack (layouts/ShellBannerStack.jsx) orders them by it. Each banner's own hook decides
// whether it shows and at which severity; nothing here knows why.

/** How serious a banner's notice is, most serious first. */
export const BANNER_SEVERITY = Object.freeze({
  BLOCKING: 'blocking', // the farm can't save changes at all (e.g. READ_ONLY)
  WARNING: 'warning', // something the user should act on soon (offline, grace, trial ending)
  INFO: 'info', // good to know (demo, a quiet trial, a phone to verify)
});

const RANK = Object.freeze({
  [BANNER_SEVERITY.BLOCKING]: 0,
  [BANNER_SEVERITY.WARNING]: 1,
  [BANNER_SEVERITY.INFO]: 2,
});
const rankOf = (severity) => RANK[severity] ?? RANK[BANNER_SEVERITY.INFO];

/**
 * The banners that show, most serious first; banners of the same severity keep the order given
 * (the stack's fixed tie order). An entry shows when its `notice` is not null.
 *
 * @param {Array<{ id: string, notice: { severity: string } | null }>} entries In tie order.
 * @returns {Array} The showing entries, ordered.
 */
export function orderBanners(entries) {
  return entries
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => entry.notice != null)
    .sort((a, b) => rankOf(a.entry.notice.severity) - rankOf(b.entry.notice.severity) || a.index - b.index)
    .map(({ entry }) => entry);
}
