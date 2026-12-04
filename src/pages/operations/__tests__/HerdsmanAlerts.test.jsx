import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import toast from 'react-hot-toast';
import HerdsmanView from '../HerdsmanView';
import { getApiErrorMessage } from '../../../lib/backendApi';
import { queuedOfflineMessage } from '../../../lib/offlinePolicy';
import { FARM_HAND_CAPABILITIES, FARM_HAND_PAGE_ACCESS, STAFF_ROLE_PAGE_DEFAULTS } from '../../../test/capabilities';

const mocks = vi.hoisted(() => ({
  heatsDue: vi.fn(),
  createHeatObservation: vi.fn(),
  listPlans: vi.fn(),
  user: null,
}));

vi.mock('../../../hooks/useTenant', () => ({ useTenant: () => ({ tenantId: 't1', farmId: 'f1' }) }));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => ({ currentUser: mocks.user }) }));
vi.mock('react-hot-toast', () => ({ default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }) }));
vi.mock('../../../lib/backendApi', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    routineApi: { listPlans: mocks.listPlans, savePlans: vi.fn() },
    // The unit helpers (feed in local measures) are not part of these tests.
    nutritionApi: { ...actual.nutritionApi, listConversions: vi.fn().mockResolvedValue([]) },
    breedingApi: { ...actual.breedingApi, heatsDue: mocks.heatsDue, createHeatObservation: mocks.createHeatObservation },
  };
});

// The backend's defaults (capabilities.md): heat alerts and heat records by their own gate, and
// no breeding page for a farm hand.
const FARM_HAND = { id: 4, role: 'FARM_HAND', page_access: FARM_HAND_PAGE_ACCESS, capabilities: FARM_HAND_CAPABILITIES };
const SUPERVISOR = { id: 3, role: 'FARM_SUPERVISOR', page_access: STAFF_ROLE_PAGE_DEFAULTS.FARM_SUPERVISOR, capabilities: ['breeding.heats_due.view'] };

const MALAIKA = { cow_id: 46, name: 'Malaika', tag_number: 'KE 0046', window_start: '2026-12-01', window_end: '2026-12-03', days_until_start: -1, is_open: true, basis: 'observed_heat' };
const NEEMA = { cow_id: 12, name: 'Neema', tag_number: 'KE 0012', window_start: '2026-12-05', window_end: '2026-12-06', days_until_start: 3, is_open: false, basis: 'ai_service' };
const heatsDue = (items, count = items.length) => ({ as_of: '2026-12-02', days: 7, count, items });

const renderView = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter><HerdsmanView /></MemoryRouter>
  </QueryClientProvider>,
);

const activeAlerts = () => screen.getByText('Active alerts').nextElementSibling.textContent;

// Opens Malaika's "Log heat" form; returns the form's cow select.
const openLogHeat = async () => {
  await screen.findByText('Malaika · KE 0046');
  fireEvent.click(screen.getAllByRole('button', { name: 'Log heat' })[0]);
  const dialog = await screen.findByRole('dialog');
  return within(dialog).getAllByRole('combobox')[0];
};

describe('Farm Task View: heat alerts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listPlans.mockResolvedValue([]);
    mocks.heatsDue.mockResolvedValue(heatsDue([MALAIKA]));
  });

  afterEach(cleanup);

  it('lists the heats due and links each cow by its cow_id, not by its label', async () => {
    mocks.user = SUPERVISOR;
    renderView();

    const link = await screen.findByRole('link', { name: 'Malaika · KE 0046' });
    // The label starts with "Malaika": parsing it would have linked to /operations/animal/Malaika.
    expect(link.getAttribute('href')).toBe('/operations/animal/46');
    expect(screen.getByText('Open now')).toBeTruthy();
    expect(screen.getByText('1 alert')).toBeTruthy();
    expect(mocks.heatsDue).toHaveBeenCalledWith(7);
  });

  it('shows a farm hand the alerts and "Log heat" without the breeding page, and no breeding hub links', async () => {
    mocks.user = FARM_HAND;
    mocks.heatsDue.mockResolvedValue(heatsDue([MALAIKA, NEEMA]));
    renderView();

    expect(await screen.findByRole('link', { name: 'Malaika · KE 0046' })).toBeTruthy();
    expect(screen.getByText('Opens in 3 days')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Log heat' })).toHaveLength(2);
    expect(document.querySelector('a[href^="/operations/breeding"]')).toBeNull();
  });

  it('counts "Active alerts" as the backend’s heats-due count', async () => {
    mocks.user = FARM_HAND;
    // The backend's count, not the number of rows on this phone.
    mocks.heatsDue.mockResolvedValue(heatsDue([MALAIKA, NEEMA], 5));
    renderView();

    await screen.findByText('Malaika · KE 0046');
    expect(activeAlerts()).toBe('5');
    expect(screen.getByText('5 alerts')).toBeTruthy();
  });

  it('shows the cow as plain text without the herd page', async () => {
    mocks.user = { ...FARM_HAND, page_access: ['tasks'] };
    renderView();

    expect(await screen.findByText('Malaika · KE 0046')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Malaika · KE 0046' })).toBeNull();
    expect(document.querySelector('a[href^="/operations/animal/"]')).toBeNull();
  });

  it('does not ask for heats due, and shows no alerts, without the heat alerts capability', async () => {
    mocks.user = { ...FARM_HAND, capabilities: ['tasks.complete'] };
    renderView();

    expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy();
    expect(mocks.heatsDue).not.toHaveBeenCalled();
    expect(screen.queryByRole('heading', { name: 'Needs attention' })).toBeNull();
    expect(screen.queryByText('Active alerts')).toBeNull();
  });

  it('hides the alerts when the backend refuses (403)', async () => {
    mocks.user = SUPERVISOR;
    mocks.heatsDue.mockRejectedValue(Object.assign(new Error('Forbidden'), { response: { status: 403, data: { code: 'FORBIDDEN' } } }));
    renderView();

    await vi.waitFor(() => expect(mocks.heatsDue).toHaveBeenCalled());
    await vi.waitFor(() => expect(screen.queryByRole('heading', { name: 'Needs attention' })).toBeNull());
    expect(mocks.heatsDue).toHaveBeenCalledTimes(1);
  });

  it('says no heats are expected when the backend has none', async () => {
    mocks.user = FARM_HAND;
    mocks.heatsDue.mockResolvedValue(heatsDue([]));
    renderView();

    expect(await screen.findByText('No heats expected in the next 7 days.')).toBeTruthy();
    expect(activeAlerts()).toBe('0');
  });

  it('offers "Log heat" only with the heat record capability', async () => {
    mocks.user = { ...FARM_HAND, capabilities: ['breeding.heats_due.view'] };
    renderView();

    await screen.findByText('Malaika · KE 0046');
    expect(screen.queryByRole('button', { name: 'Log heat' })).toBeNull();
  });

  it('"Log heat" opens the heat form with the cow chosen, and refetches the heats due once saved', async () => {
    mocks.user = FARM_HAND;
    mocks.heatsDue.mockResolvedValue(heatsDue([MALAIKA, NEEMA]));
    mocks.createHeatObservation.mockResolvedValue({ id: 9 });
    renderView();

    const cow = await openLogHeat();
    expect(cow.value).toBe('KE 0046');
    expect(cow.options[cow.selectedIndex].textContent).toBe('Malaika · KE 0046');

    mocks.heatsDue.mockResolvedValue(heatsDue([NEEMA]));
    fireEvent.submit(cow.closest('form'));

    await waitFor(() => expect(mocks.createHeatObservation).toHaveBeenCalledWith(expect.objectContaining({ cow_id: '46' })));
    await waitFor(() => expect(screen.queryByText('Malaika · KE 0046')).toBeNull());
    expect(mocks.heatsDue).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the backend’s message in a toast when the heat can’t be saved, and keeps the alert', async () => {
    mocks.user = FARM_HAND;
    const error = Object.assign(new Error('HTTP 403'), {
      response: { status: 403, data: { error: { code: 'FARM_READ_ONLY', message: 'This farm is read-only until the subscription is renewed.' } } },
    });
    mocks.createHeatObservation.mockRejectedValue(error);
    renderView();

    fireEvent.submit((await openLogHeat()).closest('form'));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(getApiErrorMessage(error, 'Could not save this heat observation. Check the details and try again.')));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(mocks.heatsDue).toHaveBeenCalledTimes(1);
  });

  it('says the heat is saved on the phone when it was queued offline', async () => {
    mocks.user = FARM_HAND;
    mocks.createHeatObservation.mockResolvedValue({ queued: true, offline: true, queue_id: 3 });
    renderView();

    fireEvent.submit((await openLogHeat()).closest('form'));

    expect(await screen.findByText(queuedOfflineMessage())).toBeTruthy();
    expect(screen.queryByText(/Heat observation recorded/)).toBeNull();
  });
});
