import { useId, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { DESKTOP_QUERY, useMediaQuery } from '../hooks/useMediaQuery';
import { useOfflineBannerNotice } from '../hooks/useOfflineBannerNotice';
import { useSubscriptionBannerNotice } from '../hooks/useSubscriptionBannerNotice';
import { useDemoBannerNotice } from '../hooks/useDemoBannerNotice';
import { usePhoneBannerNotice } from '../hooks/usePhoneBannerNotice';
import { orderBanners } from '../lib/shellBanners';
import { OfflineBannerView } from '../components/ui/OfflineBanner';
import { SubscriptionBannerView } from '../components/plan/SubscriptionBanner';
import { DemoBannerView } from '../components/plan/DemoBanner';
import { PhoneVerificationBannerView } from '../components/auth/PhoneVerificationBanner';
import { shellCopy } from '../i18n/shell';

// How each banner sits in the stack: strips run edge to edge, cards are inset.
const SLOTS = Object.freeze({
  offline: { View: OfflineBannerView, inset: false },
  subscription: { View: SubscriptionBannerView, inset: true },
  demo: { View: DemoBannerView, inset: false },
  phone: { View: PhoneVerificationBannerView, inset: true },
});

const INSET = { desktop: 'px-4 pt-4 sm:px-6 md:px-8', phone: 'px-3 pt-2' };
// On phones every control in the stack is at least 44 px tall (a thumb's tap target).
const PHONE_TAP_TARGETS = '[&_a]:min-h-11 [&_button]:min-h-11';

/**
 * The app shell's banners, above the page and never over it (they are in the page's flow, so the
 * page starts below them). Each banner's hook decides whether it shows and how serious it is; this
 * only orders and lays them out:
 * - most serious first (lib/shellBanners), ties in the order below;
 * - from `md` up, every banner in full;
 * - on phones, the first in full and compact, the rest folded into one "N more notices" line that
 *   shows them; it folds again on another page. Folded banners stay mounted (hidden), so their
 *   timers and state carry on.
 */
export default function ShellBannerStack() {
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const { pathname } = useLocation();
  const [expandedOn, setExpandedOn] = useState(null);
  const baseId = useId();
  // Called in the tie order, always all four (hooks).
  const shown = orderBanners([
    { id: 'offline', notice: useOfflineBannerNotice() },
    { id: 'subscription', notice: useSubscriptionBannerNotice() },
    { id: 'demo', notice: useDemoBannerNotice() },
    { id: 'phone', notice: usePhoneBannerNotice() },
  ]);
  if (shown.length === 0) return null;

  const phone = !isDesktop;
  const folded = phone ? shown.slice(1).map(({ id }) => id) : [];
  const expanded = expandedOn === pathname;
  const slotId = (id) => `${baseId}-${id}`;
  const copy = shellCopy.bannerStack;
  const Chevron = expanded ? ChevronUp : ChevronDown;

  return (
    <div data-banner-stack className={phone ? PHONE_TAP_TARGETS : undefined}>
      {/* One keyed list, so a banner that moves keeps its state. */}
      {shown.map(({ id, notice }) => {
        const { View, inset } = SLOTS[id];
        return (
          <div
            key={id}
            id={slotId(id)}
            data-banner={id}
            hidden={folded.includes(id) && !expanded}
            className={inset ? INSET[phone ? 'phone' : 'desktop'] : undefined}
          >
            <View notice={notice} compact={phone} />
          </div>
        );
      })}
      {folded.length > 0 && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={folded.map(slotId).join(' ')}
          onClick={() => setExpandedOn(expanded ? null : pathname)}
          className="mt-2 flex w-full items-center gap-1 border-y border-ink/10 bg-card px-4 text-left text-control text-brand hover:bg-ink-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/30"
        >
          {expanded ? copy.hide : copy.more(folded.length)}
          <Chevron size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
