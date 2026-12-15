import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PaymentClaimsQueue from '../PaymentClaimsQueue';

const api = vi.hoisted(() => ({ list: vi.fn(), approve: vi.fn(), reject: vi.fn() }));
vi.mock('../../../lib/backendApi', async (importOriginal) => ({ ...(await importOriginal()), paymentClaimsApi: api }));

const claim = (overrides = {}) => ({
  id: 7, status: 'PENDING', plan: 'MONTHLY', months: 1, amount_kes: 2500, quoted_amount_kes: 2500,
  mpesa_code: 'TLA1B2C3D4', paid_on: '2027-02-27', reject_reason: null,
  farm: { id: 'tenant_12', name: 'Kamau’s Farm', farm_code: 'MS-0012' }, ...overrides,
});
const renderQueue = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
    <PaymentClaimsQueue />
  </QueryClientProvider>,
);

describe('the platform admin’s M-Pesa payments to confirm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.list.mockResolvedValue([claim()]);
  });
  afterEach(cleanup);

  it('lists the codes to check with the farm and what was owed', async () => {
    renderQueue();
    const item = (await screen.findByText('TLA1B2C3D4')).closest('li');
    expect(within(item).getByText('MS-0012')).toBeTruthy();
    expect(within(item).getAllByText('KES 2,500')).toHaveLength(2);
    expect(api.list).toHaveBeenCalledWith('PENDING');
  });

  it('confirms a payment and reads the list again', async () => {
    api.approve.mockResolvedValue(claim({ status: 'APPROVED' }));
    renderQueue();
    await act(async () => { fireEvent.click(await screen.findByRole('button', { name: 'Confirm payment' })); });
    expect(api.approve).toHaveBeenCalledWith(7);
    await waitFor(() => expect(api.list).toHaveBeenCalledTimes(2));
  });

  it('rejects with the reason the farm will see', async () => {
    api.reject.mockResolvedValue(claim({ status: 'REJECTED' }));
    renderQueue();
    fireEvent.click(await screen.findByRole('button', { name: 'Reject' }));
    fireEvent.change(screen.getByLabelText('Why? The farm will see this.'), { target: { value: 'No such payment in M-Pesa' } });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Reject payment' })); });
    expect(api.reject).toHaveBeenCalledWith(7, 'No such payment in M-Pesa');
  });

  it('switches to confirmed payments', async () => {
    renderQueue();
    await screen.findByText('TLA1B2C3D4');
    api.list.mockResolvedValue([]);
    fireEvent.click(screen.getByRole('button', { name: 'Confirmed' }));
    await waitFor(() => expect(api.list).toHaveBeenCalledWith('APPROVED'));
    expect(await screen.findByText('Nothing here.')).toBeTruthy();
  });
});
