import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HerdsmanView from '../HerdsmanView';
import toast from 'react-hot-toast';
import { breedingApi, getApiErrorMessage, routineApi } from '../../../lib/backendApi';
import { queuedOfflineMessage } from '../../../lib/offlinePolicy';
import { FARM_HAND_CAPABILITIES, FARM_HAND_PAGE_ACCESS } from '../../../test/capabilities';

const auth = vi.hoisted(() => ({ currentUser: null }));
vi.mock('../../../hooks/useTenant', () => ({ useTenant: () => ({ tenantId: 't1', farmId: 'f1' }) }));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('react-hot-toast', () => ({ default: { error: vi.fn(), success: vi.fn() } }));
vi.mock('../../../lib/backendApi', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    routineApi: { listPlans: vi.fn(), savePlans: vi.fn() },
    breedingApi: { ...actual.breedingApi, heatsDue: vi.fn(), createHeatObservation: vi.fn() },
  };
});

// The backend's defaults (capabilities.md): heat alerts and heat records, no breeding page.
const FARM_HAND = { id: 7, role: 'FARM_HAND', page_access: FARM_HAND_PAGE_ACCESS, capabilities: FARM_HAND_CAPABILITIES };

const DAISY = { cow_id: 42, name: 'Daisy', tag_number: 'KE-042', window_start: '2026-12-01', window_end: '2026-12-03', days_until_start: -1, is_open: true, basis: 'heat' };
const BELLA = { cow_id: 51, name: 'Bella', tag_number: 'KE-051', window_start: '2026-12-05', window_end: '2026-12-07', days_until_start: 3, is_open: false, basis: 'ai' };

const renderView = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter><HerdsmanView /></MemoryRouter>
  </QueryClientProvider>,
);

// Opens Daisy's "Log heat" form and submits it as it opens, with her chosen.
const logHeatForDaisy = async () => {
  await screen.findByRole('link', { name: 'Daisy · KE-042' });
  fireEvent.click(screen.getAllByRole('button', { name: 'Log heat' })[0]);
  const dialog = await screen.findByRole('dialog');
  fireEvent.submit(within(dialog).getAllByRole('combobox')[0].closest('form'));
};

const activeAlertsStat = () => screen.queryByText('Active alerts')?.nextElementSibling;

beforeEach(() => {
  vi.clearAllMocks();
  routineApi.listPlans.mockResolvedValue([]);
  breedingApi.heatsDue.mockResolvedValue({ asOf: '2026-12-02', days: 7, count: 2, items: [DAISY, BELLA] });
});
afterEach(cleanup);

describe('Farm Task View: heat alerts', () => {
  it('shows a farm hand the heat alerts and their count, cow links by cow_id, and no breeding hub links', async () => {
    auth.currentUser = FARM_HAND;
    renderView();

    const daisy = await screen.findByRole('link', { name: 'Daisy · KE-042' });
    expect(breedingApi.heatsDue).toHaveBeenCalledTimes(1);
    expect(daisy.getAttribute('href')).toBe('/operations/animal/42');
    expect(screen.getByRole('link', { name: 'Bella · KE-051' }).getAttribute('href')).toBe('/operations/animal/51');
    expect(screen.getByText('In her heat window now, until 03 Dec.')).toBeTruthy();
    expect(screen.getByText('Heat expected from 05 Dec, in 3 days.')).toBeTruthy();
    expect(activeAlertsStat().textContent).toBe('2');
    expect(screen.getByText('2 alerts')).toBeTruthy();
    expect(document.querySelector('a[href^="/operations/breeding"]')).toBeNull();
  });

  it('neither asks for heat alerts nor shows the panel or the stat without the capability', async () => {
    auth.currentUser = { ...FARM_HAND, capabilities: ['tasks.complete'] };
    renderView();

    expect(await screen.findByText(/No routine has been set yet/)).toBeTruthy();
    expect(breedingApi.heatsDue).not.toHaveBeenCalled();
    expect(screen.queryByText('Needs attention')).toBeNull();
    expect(screen.queryByText('Active alerts')).toBeNull();
  });

  it('says no cows are expected when the backend has none', async () => {
    auth.currentUser = FARM_HAND;
    breedingApi.heatsDue.mockResolvedValue({ asOf: '2026-12-02', days: 7, count: 0, items: [] });
    renderView();

    expect(await screen.findByText('No cows expected on heat in the next 7 days.')).toBeTruthy();
    expect(activeAlertsStat().textContent).toBe('0');
  });

  it('offers "Log heat" only with the heat record capability', async () => {
    auth.currentUser = { ...FARM_HAND, capabilities: ['breeding.heats_due.view'] };
    renderView();

    await screen.findByRole('link', { name: 'Daisy · KE-042' });
    expect(screen.queryByRole('button', { name: 'Log heat' })).toBeNull();
  });

  it('"Log heat" opens the heat form with the cow chosen, and refetches the alerts once saved', async () => {
    auth.currentUser = FARM_HAND;
    breedingApi.createHeatObservation.mockResolvedValue({ id: 9 });
    renderView();

    await screen.findByRole('link', { name: 'Daisy · KE-042' });
    fireEvent.click(screen.getAllByRole('button', { name: 'Log heat' })[0]);

    const dialog = await screen.findByRole('dialog');
    const cow = within(dialog).getAllByRole('combobox')[0];
    expect(cow.value).toBe('KE-042');
    expect(cow.options[cow.selectedIndex].textContent).toBe('Daisy · KE-042');

    breedingApi.heatsDue.mockResolvedValue({ asOf: '2026-12-02', days: 7, count: 1, items: [BELLA] });
    fireEvent.submit(cow.closest('form'));

    await waitFor(() => expect(breedingApi.createHeatObservation).toHaveBeenCalledWith(expect.objectContaining({ cow_id: '42' })));
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Daisy · KE-042' })).toBeNull());
    expect(breedingApi.heatsDue).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the backend’s message in a toast when the heat can’t be saved, and keeps the alert', async () => {
    auth.currentUser = FARM_HAND;
    const error = Object.assign(new Error('HTTP 403'), {
      response: { status: 403, data: { error: { code: 'FARM_READ_ONLY', message: 'This farm is read-only until the subscription is renewed.' } } },
    });
    breedingApi.createHeatObservation.mockRejectedValue(error);
    renderView();

    await logHeatForDaisy();

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(getApiErrorMessage(error, 'Could not save this heat observation. Check the details and try again.')));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(breedingApi.heatsDue).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link', { name: 'Daisy · KE-042' })).toBeTruthy();
  });

  it('says the heat is saved on the phone when it was queued offline', async () => {
    auth.currentUser = FARM_HAND;
    breedingApi.createHeatObservation.mockResolvedValue({ queued: true, offline: true, queue_id: 3 });
    renderView();

    await logHeatForDaisy();

    expect(await screen.findByText(queuedOfflineMessage())).toBeTruthy();
    expect(screen.queryByText(/Heat observation recorded/)).toBeNull();
  });
});
