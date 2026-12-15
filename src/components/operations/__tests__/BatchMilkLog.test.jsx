import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import BatchMilkLog from '../BatchMilkLog';
import { productionApi, safetyApi } from '../../../lib/backendApi';
import offlineQueue from '../../../lib/offlineQueue';

vi.mock('../../../hooks/useTenant', () => ({ useTenant: () => ({ tenantId: 'tenant_1', farmId: 'farm_1' }) }));
vi.mock('../../../lib/offlineQueue', () => ({ default: { enqueue: vi.fn().mockResolvedValue('queued-1') } }));
vi.mock('../../../lib/backendApi', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    herdApi: {
      list: vi.fn().mockResolvedValue([
        { id: 57, tag_number: 'KE-012', name: 'Neema', status: 'Milking' },
        { id: 58, tag_number: 'KE-013', name: 'Upendo', status: 'Milking' },
        { id: 59, tag_number: 'KE-014', name: 'Baraka', status: 'Milking' },
        { id: 60, tag_number: 'KE-015', name: 'Dry Doris', status: 'Dry' },
      ]),
    },
    safetyApi: { activeHardlocks: vi.fn().mockResolvedValue([]) },
    productionApi: { ...actual.productionApi, createYield: vi.fn() },
  };
});

const renderBatch = (path = '/operations/clerk') => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter initialEntries={[path]}><BatchMilkLog onOneCow={() => {}} /></MemoryRouter>
  </QueryClientProvider>,
);
const litresFor = (name) => screen.getByLabelText(new RegExp(`^Litres for .*${name}`));

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe('BatchMilkLog', () => {
  it('lists the milking cows and saves one record per filled row, skipping empty rows', async () => {
    productionApi.createYield.mockResolvedValue({ id: 1 });
    renderBatch('/operations/clerk?date=2026-12-01');
    await screen.findByText(/Neema/);
    expect(screen.queryByText(/Dry Doris/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Evening' }));
    fireEvent.change(litresFor('Neema'), { target: { value: '12.5' } });
    fireEvent.change(litresFor('Baraka'), { target: { value: '9' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save 2 records' }));

    expect(await screen.findByText('2 records saved.')).toBeTruthy();
    expect(productionApi.createYield).toHaveBeenCalledTimes(2);
    expect(productionApi.createYield.mock.calls[0][0]).toEqual({ cow_id: '57', amount: 12.5, session: 'evening', milking_date: '2026-12-01' });
    const keys = productionApi.createYield.mock.calls.map((call) => call[1].headers['Idempotency-Key']);
    expect(new Set(keys).size).toBe(2);
    expect(litresFor('Neema').value).toBe('');
  });

  it('shows which rows failed and keeps their litres, while the others save or wait on the phone', async () => {
    productionApi.createYield
      .mockResolvedValueOnce({ id: 1 })
      .mockRejectedValueOnce(Object.assign(new Error('HTTP 400'), { response: { status: 400, data: { message: 'Amount too high' } } }))
      .mockRejectedValueOnce(Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' }));
    renderBatch();
    await screen.findByText(/Neema/);

    fireEvent.change(litresFor('Neema'), { target: { value: '10' } });
    fireEvent.change(litresFor('Upendo'), { target: { value: '99' } });
    fireEvent.change(litresFor('Baraka'), { target: { value: '8' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save 3 records' }));

    expect(await screen.findByText('1 cow wasn’t saved. Check it below and press Save again.')).toBeTruthy();
    expect(screen.getByText(/^Not saved:/)).toBeTruthy();
    expect(screen.getByText('Saved on this phone')).toBeTruthy();
    expect(offlineQueue.enqueue).toHaveBeenCalledTimes(1);
    expect(litresFor('Upendo').value).toBe('99');
    expect(screen.getByRole('button', { name: 'Save 1 record' })).toBeTruthy();
  });

  it('holds back a cow whose milk is held', async () => {
    safetyApi.activeHardlocks.mockResolvedValueOnce([{ cow_id: '58' }]);
    renderBatch();
    await screen.findByText('Milk held: on medication');
    expect(litresFor('Upendo').disabled).toBe(true);
  });
});
