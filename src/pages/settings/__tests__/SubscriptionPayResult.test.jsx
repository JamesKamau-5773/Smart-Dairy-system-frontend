import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { notifyManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SubscriptionSettings from '../SubscriptionSettings';
import { PROMPT_READY, seedManualPayments } from '../../../test/manualPayments';
import { setFarmTimeZone } from '../../../lib/localDate';

const auth = vi.hoisted(() => ({ currentUser: null, refreshUser: vi.fn() }));
const api = vi.hoisted(() => ({ start: vi.fn(), get: vi.fn() }));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('../../../lib/backendApi', async (importOriginal) => ({ ...(await importOriginal()), subscriptionPaymentsApi: api, manualPaymentsApi: { list: async () => PROMPT_READY, submit: vi.fn() } }));

const owner = (subscriptionOverrides = {}) => ({
  id: 1,
  tenant_id: 'tenant_12',
  phone_number: '+254712345678',
  account_flags: { phone_verified: true },
  capabilities: ['subscription.pay'],
  subscription: {
    status: 'READ_ONLY', farm_code: 'MS-0012', tier: 'MEDIUM', active_cows: 11, last_plan: 'MONTHLY',
    monthly_price_kes: 2500, yearly_price_kes: 25000, credit_balance_kes: 0, period_ends_at: '2027-04-01T20:59:59Z',
    ...subscriptionOverrides,
  },
});
const apiError = (status, data) => Object.assign(new Error('refused'), { isAxiosError: true, response: { status, data, headers: {} } });
const payment = (overrides = {}) => ({ id: 41, status: 'PENDING', plan: 'MONTHLY', months: 1, amount_kes: 2500, phone: '+254*****678', account_reference: 'MS-0012', result_code: null, ...overrides });

// Moves the fake clock; reads and their results land inside act.
const advance = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
let client;
const renderPage = (user = owner()) => {
  auth.currentUser = user;
  client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  seedManualPayments(client, user);
  return render(
    <QueryClientProvider client={client}>
      <SubscriptionSettings />
    </QueryClientProvider>,
  );
};
const tapPay = async () => {
  fireEvent.click(screen.getByRole('button', { name: /^Pay KES/ }));
  await advance(0);
};

describe('Subscription page: waiting for M-Pesa and the result (P4)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
    setFarmTimeZone('Africa/Nairobi');
    Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => true });
    auth.refreshUser.mockResolvedValue({});
    // Under fake timers React Query's batched 0 ms notification never reaches the page: deliver
    // it at once instead (test only; the default is restored after each test).
    notifyManager.setScheduler((callback) => callback());
  });
  afterEach(() => {
    cleanup();
    notifyManager.setScheduler((callback) => setTimeout(callback, 0));
    vi.useRealTimers();
  });

  it('success: asks for the PIN, reads the payment every 5 s, then thanks, reads the session once and shows the new period end', async () => {
    api.start.mockResolvedValue(payment());
    api.get.mockResolvedValueOnce(payment()).mockResolvedValue(payment({ status: 'PAID', completed_at: '2027-02-01T07:16:10Z' }));
    auth.refreshUser.mockResolvedValueOnce({}).mockImplementationOnce(async () => {
      auth.currentUser = owner({ status: 'ACTIVE', period_ends_at: '2027-05-01T20:59:59Z' });
    });
    renderPage();
    await tapPay();
    expect(screen.getByText('Check your phone and enter your M-Pesa PIN.')).toBeTruthy();
    expect(screen.getByText('KES 2,500 to +254*****678')).toBeTruthy();
    expect(api.get).not.toHaveBeenCalled();
    await advance(5000);
    expect(api.get).toHaveBeenCalledTimes(1);
    await advance(5000);
    expect(screen.getByText('Payment received. Thank you!')).toBeTruthy();
    expect(screen.getByText('Your farm is paid until 01 May 2027.')).toBeTruthy();
    expect(auth.refreshUser).toHaveBeenCalledTimes(2); // once on opening the page, once for the payment
    await advance(60_000);
    expect(api.get).toHaveBeenCalledTimes(2); // stopped on PAID
  });

  it('success, but the session could not be read again: thanks, without a period end that may be the old one', async () => {
    api.start.mockResolvedValue(payment());
    api.get.mockResolvedValue(payment({ status: 'PAID' }));
    auth.refreshUser.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('offline'));
    renderPage();
    await tapPay();
    await advance(5000);
    expect(screen.getByText('Payment received. Thank you!')).toBeTruthy();
    expect(screen.queryByText(/Your farm is paid until/)).toBeNull();
  });

  it('cancelled on the phone: says so, nothing charged, and Try again brings the form back', async () => {
    api.start.mockResolvedValue(payment());
    api.get.mockResolvedValue(payment({ status: 'FAILED', result_code: '1032' }));
    renderPage();
    await tapPay();
    await advance(5000);
    expect(screen.getByText('The payment did not go through. Nothing was charged.')).toBeTruthy();
    expect(screen.getByText('You cancelled the payment.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await advance(0);
    expect(screen.getByRole('button', { name: /^Pay KES/ })).toBeTruthy();
    expect(auth.refreshUser).toHaveBeenCalledTimes(1); // only on opening the page
  });

  it('expired: no answer from M-Pesa, contact support with the farm code, and offers Try again', async () => {
    api.start.mockResolvedValue(payment());
    api.get.mockResolvedValue(payment({ status: 'EXPIRED' }));
    renderPage();
    await tapPay();
    await advance(5000);
    expect(screen.getByText(/We got no answer from M-Pesa\. If money left your account, contact support with your farm code\./)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
    expect(screen.getByText('MS-0012')).toBeTruthy();
  });

  it('amount mismatch: support settles it, quote the farm code; no retry, no session read', async () => {
    api.start.mockResolvedValue(payment());
    api.get.mockResolvedValue(payment({ status: 'AMOUNT_MISMATCH' }));
    renderPage();
    await tapPay();
    await advance(5000);
    expect(screen.getByText(/The amount paid does not match the amount due\. Support will settle it; quote your farm code\. Call or WhatsApp us on 0758 763 260\./)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(screen.getByText('MS-0012')).toBeTruthy();
    expect(auth.refreshUser).toHaveBeenCalledTimes(1);
  });

  it('409 SUBSCRIPTION_PAYMENT_PENDING: follows the pending payment and starts no other', async () => {
    api.start.mockRejectedValue(apiError(409, { code: 'SUBSCRIPTION_PAYMENT_PENDING', error: 'Pending.', details: { payment_id: 77 } }));
    api.get.mockResolvedValue(payment({ id: 77 }));
    renderPage();
    await tapPay();
    expect(api.get).toHaveBeenCalledWith(77);
    expect(screen.getByText('Check your phone and enter your M-Pesa PIN.')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    await advance(30_000);
    expect(api.start).toHaveBeenCalledTimes(1);
  });

  it('still PENDING after 10 minutes: stops reading on its own, then Check again reads once', async () => {
    api.start.mockResolvedValue(payment());
    api.get.mockResolvedValue(payment());
    renderPage();
    await tapPay();
    await advance(2 * 60_000);
    expect(api.get).toHaveBeenCalledTimes(24); // every 5 s for 2 minutes
    await advance(8 * 60_000);
    expect(api.get).toHaveBeenCalledTimes(24 + 16); // then every 30 s, to 10 minutes
    expect(screen.getByText('Still waiting for M-Pesa.')).toBeTruthy();
    await advance(10 * 60_000);
    expect(api.get).toHaveBeenCalledTimes(40); // no more on its own
    fireEvent.click(screen.getByRole('button', { name: 'Check again' }));
    await advance(0);
    expect(api.get).toHaveBeenCalledTimes(41);
  });
});
