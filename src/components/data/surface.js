// The one container style for page sections: white surface, 1px border, 6px radius,
// no coloured edges or tints.
export const SURFACE = 'min-w-0 rounded-input border border-ink/10 bg-card';

// Every filter control (search, select, date range): one height and border, from tokens.
// 44px on phones (touch targets), 36px from sm up.
export const CONTROL = 'h-11 min-h-0 rounded-input border border-ink/15 bg-card text-control text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 sm:h-9';

// Figures on phones: one short row that scrolls sideways, with the next figure peeking in, so a
// page's records start on the first screen. Shared by KpiGroup ('scroll') and the Production Log.
export const STAT_SCROLL_ROW = 'flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain pb-1';
export const STAT_SCROLL_CELL = 'shrink-0 snap-start';
