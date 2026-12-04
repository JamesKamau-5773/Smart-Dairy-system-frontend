import { cleanup, render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import SubscriptionSettings from '../SubscriptionSettings';
import { setFarmTimeZone } from '../../../lib/localDate';

const auth = vi.hoisted(() => ({ currentUser: null, refreshUser: vi.fn() }));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => auth }));

// The contract's example (frontend-impact-phase-2.md S1, farm_code from phase-4 S1).
const subscription = (overrides = {}) => ({
  status: 'TRIAL',
  farm_code: 'MS-0012',
  tier: 'MEDIUM',
  active_cows: 11,
  trial_ends_at: '2027-03-01T20:59:59Z',
  period_ends_at: '2027-03-01T20:59:59Z',
  grace_ends_at: '2027-03-04T20:59:59Z',
  read_only_since: null,
  days_left: 51,
  is_founding: true,
  price_lock_until: null,
  monthly_price_kes: 2500,
  yearly_price_kes: 25000,
  credit_balance_kes: 0,
  ...overrides,
});
const renderPage = (sub = subscription(), capabilities = ['subscription.pay']) => {
  auth.currentUser = { id: 1, tenant_id: 'tenant_12', capabilities, subscription: sub };
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
      <SubscriptionSettings />
    </QueryClientProvider>,
  );
};
const row = (label) => screen.getByText(label).closest('div');

describe('Subscription page', () => {
  beforeAll(() => setFarmTimeZone('Africa/Nairobi'));
  beforeEach(() => {
    vi.clearAllMocks();
    auth.refreshUser.mockResolvedValue({});
  });
  afterEach(cleanup);

  it('reads the session again when it opens, so the values are the backend’s latest', () => {
    renderPage();
    expect(auth.refreshUser).toHaveBeenCalledTimes(1);
  });

  it('shows every value as the backend sent it: status, tier label, animals counted, dates, prices, credit', () => {
    renderPage();
    expect(within(row('Status')).getByText('Free trial')).toBeTruthy();
    expect(within(row('Plan')).getByText('Growing')).toBeTruthy();
    expect(within(row('Animals counted')).getByText('11')).toBeTruthy();
    expect(row('Animals counted').textContent).toContain('calves included');
    expect(within(row('Period ends')).getByText('01 Mar 2027')).toBeTruthy();
    expect(within(row('Grace ends')).getByText('04 Mar 2027')).toBeTruthy();
    expect(within(row('Monthly price')).getByText('KES 2,500')).toBeTruthy();
    expect(within(row('Yearly price')).getByText('KES 25,000')).toBeTruthy();
    expect(within(row('Credit')).getByText('KES 0')).toBeTruthy();
    expect(within(row('Founding farm price')).getByText('Launch price, locked from your first payment')).toBeTruthy();
    expect(screen.queryByText('Read-only since')).toBeNull();
    expect(document.body.textContent).not.toMatch(/\bcows?\b/i);
  });

  it('shows the founding lock’s end, the read-only date, and no founding row for other farms', () => {
    renderPage(subscription({ status: 'READ_ONLY', tier: 'LARGE', read_only_since: '2027-03-04T21:00:00Z', price_lock_until: '2028-03-01T20:59:59Z' }));
    expect(within(row('Status')).getByText('Read-only')).toBeTruthy();
    expect(within(row('Plan')).getByText('Large')).toBeTruthy();
    expect(within(row('Read-only since')).getByText('05 Mar 2027')).toBeTruthy();
    expect(within(row('Founding farm price')).getByText('Launch price until 01 Mar 2028')).toBeTruthy();
    cleanup();
    renderPage(subscription({ is_founding: false, tier: 'SMALL' }));
    expect(within(row('Plan')).getByText('Small')).toBeTruthy();
    expect(screen.queryByText('Founding farm price')).toBeNull();
  });

  it('without subscription.pay: the manual instructions with the farm code, never the tenant id, and no invented number or till', () => {
    renderPage(subscription(), []);
    expect(screen.queryByRole('button', { name: /^Pay / })).toBeNull();
    const pay = screen.getByRole('region', { name: 'How to pay' });
    expect(within(pay).getByText('Payment details will be shown here.')).toBeTruthy();
    expect(within(pay).getByText('Farm code')).toBeTruthy();
    expect(within(pay).getByText('MS-0012')).toBeTruthy();
    expect(pay.textContent).not.toContain('tenant_12');
    expect(pay.textContent).not.toMatch(/till|paybill|07\d{8}|\+254/i);
  });

  it('shows no farm code when the backend sent none', () => {
    renderPage(subscription({ farm_code: null }), []);
    expect(screen.queryByText('Farm code')).toBeNull();
  });

  it('shows no plan when the session has no subscription yet', () => {
    renderPage(null);
    expect(screen.getByText('There is no subscription to show for this farm yet.')).toBeTruthy();
    expect(screen.queryByText('Status')).toBeNull();
  });
});
