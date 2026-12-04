import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ShellBannerStack from '../ShellBannerStack';

// The stack only orders and lays out: each banner's hook and view stand in here.
const notices = vi.hoisted(() => ({ offline: null, subscription: null, demo: null, phone: null }));
vi.mock('../../hooks/useOfflineBannerNotice', () => ({ useOfflineBannerNotice: () => notices.offline }));
vi.mock('../../hooks/useSubscriptionBannerNotice', () => ({ useSubscriptionBannerNotice: () => notices.subscription }));
vi.mock('../../hooks/useDemoBannerNotice', () => ({ useDemoBannerNotice: () => notices.demo }));
vi.mock('../../hooks/usePhoneBannerNotice', () => ({ usePhoneBannerNotice: () => notices.phone }));
const view = vi.hoisted(() => (id) => function StubView({ notice, compact }) {
  // Like the real banners: a live region with a control in it.
  return <div role="alert" aria-live="polite" data-testid="banner" data-compact={String(compact)}>{`${id}:${notice.severity}`}<button type="button">{`${id} action`}</button></div>;
});
vi.mock('../../components/ui/OfflineBanner', () => ({ OfflineBannerView: view('offline') }));
vi.mock('../../components/plan/SubscriptionBanner', () => ({ SubscriptionBannerView: view('subscription') }));
vi.mock('../../components/plan/DemoBanner', () => ({ DemoBannerView: view('demo') }));
vi.mock('../../components/auth/PhoneVerificationBanner', () => ({ PhoneVerificationBannerView: view('phone') }));

const setWidth = (desktop) => {
  window.matchMedia = (query) => ({ matches: desktop && query === '(min-width: 768px)', addEventListener: () => {}, removeEventListener: () => {} });
};
function NavigateProbe() {
  const navigate = useNavigate();
  return <button type="button" onClick={() => navigate('/herd')}>Go to the herd</button>;
}
const renderStack = () => render(
  <MemoryRouter initialEntries={['/dashboard']}>
    <ShellBannerStack />
    <NavigateProbe />
  </MemoryRouter>,
);
const visibleBanners = () => screen.getAllByTestId('banner').filter((el) => !el.closest('[hidden]')).map((el) => el.firstChild.textContent);
const worstCase = () => Object.assign(notices, {
  offline: { severity: 'warning' }, subscription: { severity: 'blocking' }, demo: null, phone: { severity: 'info' },
});

describe('ShellBannerStack', () => {
  beforeEach(() => {
    Object.assign(notices, { offline: null, subscription: null, demo: null, phone: null });
  });
  afterEach(() => {
    cleanup();
    delete window.matchMedia;
  });

  it('renders nothing when no banner has anything to say', () => {
    setWidth(false);
    const { container } = renderStack();
    expect(container.querySelector('[data-banner-stack]')).toBeNull();
  });

  it('desktop: every banner in full, most serious first, none folded', () => {
    setWidth(true);
    worstCase();
    renderStack();
    expect(visibleBanners()).toEqual(['subscription:blocking', 'offline:warning', 'phone:info']);
    expect(screen.getAllByTestId('banner').every((el) => el.dataset.compact === 'false')).toBe(true);
    expect(screen.queryByRole('button', { name: /more notices/ })).toBeNull();
  });

  it('orders by severity: offline before a subscription warning, the demo after both', () => {
    setWidth(true);
    Object.assign(notices, { offline: { severity: 'warning' }, subscription: { severity: 'warning' }, demo: { severity: 'info' } });
    renderStack();
    expect(visibleBanners()).toEqual(['offline:warning', 'subscription:warning', 'demo:info']);
  });

  it('phone: the most serious in full and compact, the rest folded into one line that shows them', () => {
    setWidth(false);
    worstCase();
    renderStack();
    expect(visibleBanners()).toEqual(['subscription:blocking']);
    expect(screen.getAllByTestId('banner').every((el) => el.dataset.compact === 'true')).toBe(true);
    // Folded banners stay mounted, so their timers and state carry on.
    expect(screen.getAllByTestId('banner')).toHaveLength(3);

    const more = screen.getByRole('button', { name: '2 more notices' });
    expect(more.getAttribute('aria-expanded')).toBe('false');
    expect(more.getAttribute('aria-controls').split(' ')).toHaveLength(2);
    fireEvent.click(more);
    expect(visibleBanners()).toEqual(['subscription:blocking', 'offline:warning', 'phone:info']);
    const hide = screen.getByRole('button', { name: 'Hide notices' });
    expect(hide.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(hide);
    expect(visibleBanners()).toEqual(['subscription:blocking']);
  });

  it('phone: folded banners are display:none, out of the accessibility tree and its live regions, until shown', () => {
    setWidth(false);
    worstCase();
    const { container } = renderStack();
    const folded = [...container.querySelectorAll('[data-banner]')].filter((slot) => slot.hasAttribute('hidden'));
    expect(folded.map((slot) => slot.dataset.banner)).toEqual(['offline', 'phone']);
    folded.forEach((slot) => expect(getComputedStyle(slot).display).toBe('none'));
    // Only the banner in full is reachable: one live region, one of the banners' controls.
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.getAllByRole('alert', { hidden: true })).toHaveLength(3);
    expect(screen.getAllByRole('button', { name: / action$/ }).map((el) => el.textContent)).toEqual(['subscription action']);

    fireEvent.click(screen.getByRole('button', { name: '2 more notices' }));
    expect(container.querySelectorAll('[data-banner][hidden]')).toHaveLength(0);
    expect(screen.getAllByRole('alert')).toHaveLength(3);
    expect(screen.getAllByRole('button', { name: / action$/ })).toHaveLength(3);
  });

  it('phone: folds again on another page', () => {
    setWidth(false);
    worstCase();
    renderStack();
    fireEvent.click(screen.getByRole('button', { name: '2 more notices' }));
    expect(visibleBanners()).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: 'Go to the herd' }));
    expect(visibleBanners()).toEqual(['subscription:blocking']);
    expect(screen.getByRole('button', { name: '2 more notices' })).toBeTruthy();
  });

  it('phone: one banner alone has no fold line; "1 more notice" for two', () => {
    setWidth(false);
    notices.phone = { severity: 'info' };
    const { unmount } = renderStack();
    expect(screen.queryByRole('button', { name: /more notice/ })).toBeNull();
    unmount();
    notices.offline = { severity: 'warning' };
    renderStack();
    expect(screen.getByRole('button', { name: '1 more notice' })).toBeTruthy();
  });

  it('phone: 44 px tap targets for every control in the stack; desktop leaves them as they are', () => {
    setWidth(false);
    worstCase();
    const { container, unmount } = renderStack();
    expect(container.querySelector('[data-banner-stack]').className).toContain('[&_button]:min-h-11');
    unmount();
    setWidth(true);
    const desktop = renderStack();
    expect(desktop.container.querySelector('[data-banner-stack]').className).toBe('');
  });

  it('sits in the page flow, never over it: nothing in the stack is fixed, absolute or sticky', () => {
    setWidth(false);
    worstCase();
    const { container } = renderStack();
    const stack = container.querySelector('[data-banner-stack]');
    const positioned = [stack, ...stack.querySelectorAll('*')].filter((el) => /(^|\s)(fixed|absolute|sticky)(\s|$)/.test(el.getAttribute('class') ?? ''));
    expect(positioned).toEqual([]);
  });
});
