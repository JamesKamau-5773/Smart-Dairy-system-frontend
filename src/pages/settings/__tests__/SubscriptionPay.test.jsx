import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SubscriptionSettings from '../SubscriptionSettings';

const auth = vi.hoisted(() => ({ currentUser: null, refreshUser: vi.fn() }));
const api = vi.hoisted(() => ({ start: vi.fn(), get: vi.fn() }));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('../../../lib/backendApi', async (importOriginal) => ({ ...(await importOriginal()), subscriptionPaymentsApi: api }));

const PAY = 'subscription.pay';
const owner = (subscriptionOverrides = {}, userOverrides = {}) => ({
  id: 1,
  phone_number: '+254712345678',
  account_flags: { phone_verified: true },
  capabilities: [PAY],
  subscription: {
    status: 'TRIAL', farm_code: 'MS-0012', tier: 'MEDIUM', active_cows: 11, last_plan: null,
    monthly_price_kes: 2500, yearly_price_kes: 25000, credit_balance_kes: 0, ...subscriptionOverrides,
  },
  ...userOverrides,
});
const apiError = (status, data) => Object.assign(new Error('refused'), { isAxiosError: true, response: { status, data, headers: {} } });
const pending = (overrides = {}) => ({ id: 41, status: 'PENDING', plan: 'MONTHLY', months: 1, amount_kes: 2500, phone: '+254*****678', account_reference: 'MS-0012', result_code: null, ...overrides });

const setOnline = (value) => Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => value });
const renderPage = (user = owner()) => {
  auth.currentUser = user;
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
      <SubscriptionSettings />
    </QueryClientProvider>,
  );
};
const payButton = () => screen.getByRole('button', { name: /^Pay KES|Sending the prompt/ });

describe('Subscription page: the M-Pesa pay form (backend Phase 4)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setOnline(true);
    auth.refreshUser.mockResolvedValue({});
  });
  afterEach(cleanup);

  it('offers both plans with the backend’s amounts, the last plan preselected, and the verified phone prefilled', () => {
    renderPage(owner({ last_plan: 'YEARLY' }));
    expect(screen.getByText('KES 2,500 a month')).toBeTruthy();
    expect(screen.getByText('KES 25,000 a year')).toBeTruthy();
    expect(screen.getByRole('radio', { name: /Yearly/ }).checked).toBe(true);
    expect(screen.getByLabelText('M-Pesa phone number').value).toBe('+254712345678');
    expect(payButton().textContent).toBe('Pay KES 25,000');
    expect(screen.getByText('MS-0012')).toBeTruthy();
  });

  it('leaves the phone empty when it is not verified, and sends none, so the backend decides', async () => {
    api.start.mockResolvedValue(pending());
    renderPage(owner({}, { account_flags: { phone_verified: false } }));
    expect(screen.getByLabelText('M-Pesa phone number').value).toBe('');
    await act(async () => { fireEvent.click(payButton()); });
    expect(api.start).toHaveBeenCalledWith({ plan: 'MONTHLY', phone: undefined }, expect.stringMatching(/^web:/));
  });

  it('sends the chosen plan and typed number with a new Idempotency-Key for each tap', async () => {
    api.start.mockRejectedValueOnce(apiError(502, { code: 'MPESA_REQUEST_FAILED' })).mockResolvedValueOnce(pending({ plan: 'YEARLY' }));
    renderPage();
    fireEvent.click(screen.getByRole('radio', { name: /Yearly/ }));
    fireEvent.change(screen.getByLabelText('M-Pesa phone number'), { target: { value: ' 0711 222 333 ' } });
    await act(async () => { fireEvent.click(payButton()); });
    await waitFor(() => expect(payButton().disabled).toBe(false));
    await act(async () => { fireEvent.click(payButton()); });
    expect(api.start).toHaveBeenCalledTimes(2);
    const [[first, firstKey], [second, secondKey]] = api.start.mock.calls;
    expect(first).toEqual({ plan: 'YEARLY', phone: '0711 222 333' });
    expect(second).toEqual(first);
    expect(firstKey).not.toBe(secondKey);
  });

  it('never sends twice for a double tap: busy while the first is being sent', async () => {
    let answer;
    api.start.mockImplementation(() => new Promise((resolve) => { answer = resolve; }));
    renderPage();
    await act(async () => {
      fireEvent.click(payButton());
      fireEvent.click(payButton());
    });
    expect(api.start).toHaveBeenCalledTimes(1);
    expect(payButton().disabled).toBe(true);
    expect(payButton().textContent).toBe('Sending the prompt…');
    await act(async () => { answer(pending()); });
  });

  it('lets a READ_ONLY farm pay: paying is how it becomes writable again', () => {
    renderPage(owner({ status: 'READ_ONLY', days_left: 0 }));
    expect(payButton().disabled).toBe(false);
  });

  it('shows no form without subscription.pay', () => {
    renderPage(owner({}, { capabilities: [] }));
    expect(screen.queryByRole('button', { name: /^Pay / })).toBeNull();
    expect(screen.queryByLabelText('M-Pesa phone number')).toBeNull();
  });

  it('offline: Pay is disabled, says it needs a connection, and nothing is sent or queued', async () => {
    setOnline(false);
    renderPage();
    expect(payButton().disabled).toBe(true);
    expect(screen.getByText('Paying needs an internet connection.')).toBeTruthy();
    await act(async () => { fireEvent.submit(payButton().closest('form')); });
    expect(api.start).not.toHaveBeenCalled();
  });

  it('shows a bad number under the phone field, from the backend’s field error', async () => {
    api.start.mockRejectedValue(apiError(400, { code: 'VALIDATION_ERROR', error: 'Invalid phone.', fields: { phone: 'invalid' } }));
    renderPage();
    await act(async () => { fireEvent.click(payButton()); });
    const field = screen.getByLabelText('M-Pesa phone number');
    await waitFor(() => expect(field.getAttribute('aria-invalid')).toBe('true'));
    expect(document.getElementById('pay-phone-error').textContent).toBeTruthy();
  });

  it('falls back to the manual instructions when the backend answers MPESA_NOT_CONFIGURED', async () => {
    api.start.mockRejectedValue(apiError(503, { code: 'MPESA_NOT_CONFIGURED', error: 'Not configured.' }));
    renderPage();
    await act(async () => { fireEvent.click(payButton()); });
    expect(await screen.findByRole('heading', { name: 'How to pay' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Pay / })).toBeNull();
    expect(screen.getByText('Payment details will be shown here.')).toBeTruthy();
    expect(screen.getByText('MS-0012')).toBeTruthy();
  });
});
