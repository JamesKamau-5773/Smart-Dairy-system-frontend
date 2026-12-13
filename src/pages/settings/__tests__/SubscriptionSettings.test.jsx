import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import SubscriptionSettings from '../SubscriptionSettings';
import { setFarmTimeZone } from '../../../lib/localDate';

const auth = vi.hoisted(() => ({ currentUser: null, refreshUser: vi.fn() }));
const manualApi = vi.hoisted(() => ({ list: vi.fn(), submit: vi.fn() }));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('../../../lib/backendApi', async (importOriginal) => ({ ...(await importOriginal()), manualPaymentsApi: manualApi }));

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
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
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
    manualApi.list.mockResolvedValue({ instructions: null, promptAvailable: true, claims: [] });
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

  it('without subscription.pay: says the owner pays, with the farm code, never the tenant id, and no number or till', () => {
    renderPage(subscription(), []);
    expect(screen.queryByRole('button', { name: /^Pay / })).toBeNull();
    const pay = screen.getByRole('region', { name: 'How to pay' });
    expect(within(pay).getByText('The farm owner pays the subscription from their account.')).toBeTruthy();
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
  describe('paying by M-Pesa outside the app (the in-app prompt is not set up)', () => {
    const SEND_MONEY = { method: 'SEND_MONEY', number: '0700000001', account_number: null, name: 'Maziwa Smart' };
    const claim = (overrides = {}) => ({ id: 7, status: 'PENDING', plan: 'MONTHLY', months: 1, amount_kes: 2500, quoted_amount_kes: 2500, mpesa_code: 'TLA1B2C3D4', paid_on: '2027-02-27', reject_reason: null, ...overrides });
    const manual = (overrides = {}) => ({ instructions: SEND_MONEY, promptAvailable: false, claims: [], ...overrides });

    it('shows where to send the money exactly as the backend set it, and no prompt', async () => {
      manualApi.list.mockResolvedValue(manual());
      renderPage();
      expect(await screen.findByText('0700000001')).toBeTruthy();
      expect(screen.getByText('Maziwa Smart')).toBeTruthy();
      expect(screen.getByText('MS-0012')).toBeTruthy();
      expect(screen.queryByLabelText('M-Pesa phone number')).toBeNull();
    });

    it('a paybill shows the farm code as its account number', async () => {
      manualApi.list.mockResolvedValue(manual({ instructions: { method: 'PAYBILL', number: '247247', account_number: 'MS-0012', name: null } }));
      renderPage();
      const account = (await screen.findByText('Account number')).closest('div');
      expect(within(account).getByText('MS-0012')).toBeTruthy();
      expect(screen.queryByText('Farm code')).toBeNull();
    });

    it('sends the plan, the amount, the code and the date; the amount starts at the plan’s price', async () => {
      manualApi.list.mockResolvedValue(manual());
      manualApi.submit.mockResolvedValue(claim());
      renderPage();
      const amount = await screen.findByLabelText('Amount sent (KES)');
      expect(amount.value).toBe('2500');
      fireEvent.click(screen.getByLabelText(/Yearly/));
      expect(amount.value).toBe('25000');
      fireEvent.change(screen.getByLabelText('M-Pesa code'), { target: { value: 'tla1b2c3d4' } });
      fireEvent.change(screen.getByLabelText('Date sent'), { target: { value: '2027-02-27' } });
      await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Send for confirmation' })); });
      expect(manualApi.submit).toHaveBeenCalledWith({ plan: 'YEARLY', mpesa_code: 'TLA1B2C3D4', amount_kes: '25000', paid_on: '2027-02-27' });
      await waitFor(() => expect(manualApi.list).toHaveBeenCalledTimes(2));
    });

    it('shows the backend’s field error under the code', async () => {
      manualApi.list.mockResolvedValue(manual());
      manualApi.submit.mockRejectedValue(Object.assign(new Error('refused'), { isAxiosError: true, response: { status: 409, headers: {}, data: { code: 'PAYMENT_CLAIM_DUPLICATE_CODE', error: 'Duplicate.', fields: { mpesa_code: 'duplicate' } } } }));
      renderPage();
      fireEvent.change(await screen.findByLabelText('M-Pesa code'), { target: { value: 'TLA1B2C3D4' } });
      await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Send for confirmation' })); });
      await waitFor(() => expect(screen.getByLabelText('M-Pesa code').getAttribute('aria-invalid')).toBe('true'));
    });

    it('while a code waits for confirmation: says so, asks for no other, and lists the codes with the reason for a rejected one', async () => {
      manualApi.list.mockResolvedValue(manual({ claims: [claim(), claim({ id: 6, status: 'REJECTED', mpesa_code: 'TLA0000000', reject_reason: 'No such payment in M-Pesa' })] }));
      renderPage();
      expect(await screen.findByText('Waiting for confirmation', { selector: 'p.text-body-strong' })).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Send for confirmation' })).toBeNull();
      expect(screen.getByText('Not confirmed')).toBeTruthy();
      expect(screen.getByText('Reason: No such payment in M-Pesa')).toBeTruthy();
    });

    it('with nothing set up on the server: no form and no invented number', async () => {
      manualApi.list.mockResolvedValue(manual({ instructions: null }));
      renderPage();
      expect(await screen.findByText('Payment details will be shown here.')).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Send for confirmation' })).toBeNull();
    });
  });
});
