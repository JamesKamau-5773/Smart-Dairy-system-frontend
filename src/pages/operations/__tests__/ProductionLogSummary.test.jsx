import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { setFarmTimeZone } from '../../../lib/localDate';
import YieldLog from '../productionLog';

void React;
// Times show in the farm's timezone; pin it so they don't follow the machine's (UTC on CI).
beforeAll(() => setFarmTimeZone('Africa/Nairobi'));
afterEach(cleanup);
// jsdom has no CSS.escape; the browser's is used to find the day to scroll to.
globalThis.CSS ??= { escape: (value) => value };
Element.prototype.scrollIntoView ??= () => {};

const api = vi.hoisted(() => ({ listDailyYield: vi.fn(), getPeriodSummary: vi.fn(), getGroupTotals: vi.fn(), dailyYieldTotals: vi.fn(), listMilkDispositionsWithTotals: vi.fn(), verifyYield: vi.fn(), deleteYield: vi.fn(), herdList: vi.fn() }));
const toast = vi.hoisted(() => Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }));
vi.mock('react-hot-toast', () => ({ default: toast }));
// The farm milks Morning and Evening (the session's milking_sessions, BR-034).
const auth = vi.hoisted(() => ({ currentUser: { id: 1, role: 'FARMER', milking_sessions: ['Morning', 'Evening'], capabilities: [] } }));

vi.mock('../../../hooks/useTenant', () => ({ useTenant: () => ({ tenantId: 'tenant_1', farmId: 'farm_1' }) }));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('../../../lib/localDate', async (importOriginal) => ({ ...(await importOriginal()), todayLocalIso: () => '2026-11-16', farmToday: () => '2026-11-16' }));
vi.mock('../../../lib/backendApi', async (importOriginal) => {
  const actual = await importOriginal();
  const resolvesEmpty = () => vi.fn().mockResolvedValue([]);
  return {
    ...actual,
    productionApi: {
      listDailyYield: api.listDailyYield,
      getPeriodSummary: api.getPeriodSummary,
      getGroupTotals: api.getGroupTotals,
      dailyYieldTotals: api.dailyYieldTotals,
      listMilkDispositionsWithTotals: api.listMilkDispositionsWithTotals,
      listMilkDispositions: resolvesEmpty(),
      deleteYield: api.deleteYield,
      verifyYield: api.verifyYield,
    },
    safetyApi: { activeHardlocks: resolvesEmpty() },
    herdApi: { list: api.herdList },
  };
});

// One session's record, as /yield/daily sends it (a milk-list row with `litres`).
const record = (id, session, extra = {}) => ({ id, session, litres: '5.0', status: 'VERIFIED', milker_name: null, recorded_by: 4, recorded_by_name: null, timestamp: '2026-11-15T03:10:00+00:00', record_count: 1, ...extra });
// One cow's farm day.
const cowDay = (cow, day, sessions, extra = {}) => ({
  key: `${day}|${cow}`, cow_id: cow, cow_tag: cow, cow_name: cow, day,
  bucket: { year: day.slice(0, 4), month: day.slice(0, 7), day },
  sessions: { Morning: null, Evening: null, ...sessions },
  total_litres: '5.0', avg_litres: null, vs_avg_litres: null, significant_drop: false, status: 'VERIFIED', milker_names: [],
  ...extra,
});
const list = (items, farmToday = null) => ({ items, farmToday, total: items.length });

const novemberDays = [
  cowDay('Joyce', '2026-11-15', { Morning: record('y0', 'Morning', { litres: '6.0' }), Evening: record('y1', 'Evening') }, { total_litres: '11.0' }),
  cowDay('Sofia', '2026-11-15', {
    Evening: record('y2', 'Evening', { litres: '6.5', status: 'FLAGGED', recorded_by: null, recorded_via: 'whatsapp' }),
  }, { total_litres: '6.5', status: 'FLAGGED', vs_avg_litres: '-2.1', significant_drop: true, avg_litres: '8.6' }),
];
const novemberGroups = { groups: [
  { level: 'year', key: '2026', label: '2026', litres: '17.5', entries: 3 },
  { level: 'month', key: '2026-11', parent: '2026', label: 'November', litres: '17.5', entries: 3 },
  { level: 'day', key: '2026-11-15', parent: '2026-11', litres: '17.5', entries: 3 },
] };

const renderLog = (path = '/operations/yield') => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter initialEntries={[path]}><YieldLog /></MemoryRouter>
  </QueryClientProvider>,
);

const yearParams = { date_from: '2026-01-01', date_to: '2026-11-16' };
// The rows are read a month at a time: on open, the range's newest month only.
const novemberParams = { date_from: '2026-11-01', date_to: '2026-11-16' };

beforeEach(() => {
  vi.clearAllMocks();
  auth.currentUser = { id: 1, role: 'FARMER', milking_sessions: ['Morning', 'Evening'], capabilities: [] };
  api.listDailyYield.mockResolvedValue(list(novemberDays));
  api.getGroupTotals.mockResolvedValue(novemberGroups);
  api.getPeriodSummary.mockResolvedValue({ label: '2026', current: { litres: '3761.0', entries: 563, avg_litres_per_day: '11.8' } });
  api.dailyYieldTotals.mockResolvedValue({ totalRecords: 3, totalLitres: 17.5, verified: 560, pending: 1, flagged: 2, isolated: 0, cowDays: 2, sessionCounts: { Morning: 1, Evening: 2 } });
  api.verifyYield.mockResolvedValue({});
  api.herdList.mockResolvedValue([]);
  api.deleteYield.mockResolvedValue({});
  api.listMilkDispositionsWithTotals.mockResolvedValue({
    items: [{ id: 'd1', date: '2026-11-11', calfId: 9, calfName: 'Success', calfTag: 'S-009', liters: 4, notes: '' }],
    count: 53,
    totalLitres: null,
  });
});

// The phone cards (shown below md) in the milk entries section; the filters are in the panel above.
const phoneList = () => document.querySelector('section[aria-label="Milk entries"] > .md\\:hidden');

const rowOf = async (table, cow) => (await within(table).findByRole('link', { name: `${cow} · ${cow}` })).closest('tr');
const cellsOf = async (table, cow) => (await rowOf(table, cow)).querySelectorAll('td');
const openDetails = async (table, cow) => {
  const toggle = within((await cellsOf(table, cow))[0]).getByRole('button', { name: `More details for ${cow} · ${cow}` });
  fireEvent.click(toggle);
  return document.getElementById(toggle.getAttribute('aria-controls'));
};
const termsOf = (container) => within(container).getAllByRole('term').map((term) => [term.textContent, term.nextElementSibling.textContent]);

describe('Production Log: one row per cow per day (BR-034)', () => {
  it('shows the backend’s total volume and status counts for the same filters as the table', async () => {
    renderLog();
    const tiles = await screen.findByRole('region', { name: 'Milk totals' });
    await within(tiles).findByText('3,761.0');
    expect(within(tiles).getAllByRole('term').map((term) => term.textContent))
      .toEqual(['Total Volume', 'Verified Entries', 'Pending Entries', 'Flagged Entries']);
    expect(within(tiles).getAllByRole('definition').map((value) => value.textContent)).toEqual(['3,761.0L', '560', '1', '2']);

    expect(api.listDailyYield).toHaveBeenCalledWith(novemberParams);
    expect(api.dailyYieldTotals).toHaveBeenCalledWith(yearParams);
    expect(api.getGroupTotals).toHaveBeenCalledWith({ ...yearParams, levels: 'year,month,day' });
    expect(api.getPeriodSummary).toHaveBeenCalledWith({ ...yearParams, period: 'year', anchor: '2026-01-01' });
  });

  it('shows "—" for a count the backend didn’t send, never a zero', async () => {
    api.dailyYieldTotals.mockResolvedValue({ totalRecords: null, totalLitres: null, verified: null, pending: null, flagged: null, isolated: null });
    renderLog();
    const tiles = await screen.findByRole('region', { name: 'Milk totals' });
    await waitFor(() => expect(within(tiles).getAllByRole('definition')[1].textContent).toBe('—'));
  });

  it('gives each of the farm’s sessions a column, in the day’s order, then the day’s total', async () => {
    renderLog();
    const table = await screen.findByRole('table');
    expect(within(table).getAllByRole('columnheader').map((th) => th.textContent)).toEqual(
      ['', 'Cow', 'Morning', 'Evening', 'Total (L)', 'Status', 'vs 7-day Avg', 'Actions'],
    );

    const joyce = await cellsOf(table, 'Joyce');
    expect([...joyce].slice(2, 7).map((td) => td.textContent)).toEqual(['6.0', '5.0', '11.0', 'Verified', '—']);
    // The Cow cell is the name alone: no decorative mark before it.
    expect(joyce[1].firstChild.firstChild.tagName).toBe('A');
    expect(joyce[1].querySelector('[aria-hidden="true"]')).toBeNull();

    const sofia = await cellsOf(table, 'Sofia');
    expect([...sofia].slice(2, 7).map((td) => td.textContent)).toEqual(['—', '6.5', '6.5', 'Flagged', '−2.1 L']);
    // Exceptions are strong; a significant drop is red. Plain text, no icon.
    expect(sofia[5].firstChild.className).toContain('text-danger-900');
    expect(sofia[5].querySelector('svg')).toBeNull();
    expect(sofia[6].firstChild.className).toContain('text-danger-900');
  });

  it('adds a column for another session a listed day has a record for, still in the day’s order', async () => {
    api.listDailyYield.mockResolvedValue(list([cowDay('Neema', '2026-11-15', { Midday: record('m1', 'Midday') })]));
    renderLog();
    const table = await screen.findByRole('table');
    await rowOf(table, 'Neema');
    expect(within(table).getAllByRole('columnheader').map((th) => th.textContent).slice(2, 5)).toEqual(['Morning', 'Afternoon', 'Evening']);
  });

  it('says when a session holds duplicate records: the latest is shown, the total counts them all', async () => {
    api.listDailyYield.mockResolvedValue(list([cowDay('Joyce', '2026-11-15', { Morning: record('y9', 'Morning', { litres: '6.0', record_count: 2 }) }, { total_litres: '11.0' })]));
    renderLog();
    const table = await screen.findByRole('table');
    const morning = (await cellsOf(table, 'Joyce'))[2];
    expect(within(morning).getByTitle('2 records in this session: the latest is shown, the total counts all of them').textContent).toContain('×2');
  });

  it('never makes who milked or who recorded a column; each recorded session’s are in the row’s details', async () => {
    renderLog();
    const table = await screen.findByRole('table');
    expect(table.querySelectorAll('col')).toHaveLength(8);
    const headers = within(table).getAllByRole('columnheader').map((th) => th.textContent);
    for (const name of ['Milker', 'Milked by', 'Recorded By', 'Recorded by']) expect(headers).not.toContain(name);

    const joyce = await openDetails(table, 'Joyce');
    expect(termsOf(joyce).slice(0, 4)).toEqual([
      ['Morning: milked by', 'Not recorded'],
      ['Morning: recorded by', 'Team member'],
      ['Evening: milked by', 'Not recorded'],
      ['Evening: recorded by', 'Team member'],
    ]);
    // A session without a record has no people to show.
    const sofia = await openDetails(table, 'Sofia');
    expect(termsOf(sofia).slice(0, 2)).toEqual([['Evening: milked by', 'Not recorded'], ['Evening: recorded by', 'WhatsApp']]);
  });

  it('fits the table to its container: no minimum width, no sideways scroll', async () => {
    renderLog();
    const table = await screen.findByRole('table');
    expect(table.parentElement.className).toBe('hidden md:block');
    expect(table.className).toContain('table-fixed');
    expect(table.className).not.toMatch(/min-w-/);
    // Cow has no width, so it takes what the sized columns leave.
    expect([...table.querySelectorAll('col')].map((col) => col.className)[1]).toBe('');
  });

  it('shows lower-priority columns from a width up, and lists them in the row’s details below it', async () => {
    renderLog();
    const table = await screen.findByRole('table');
    const cols = [...table.querySelectorAll('col')].map((col) => col.className);
    expect(cols.slice(2, 7)).toEqual([
      'w-[5.5rem] hidden min-[1120px]:table-column',
      'w-[5.5rem] hidden min-[1120px]:table-column',
      'w-[6.5rem]',
      'w-[8.5rem] hidden lg:table-column',
      'w-[7rem] hidden xl:table-column',
    ]);
    const cells = await cellsOf(table, 'Sofia');
    expect(cells[2].className).toContain('hidden min-[1120px]:table-cell');
    expect(cells[5].className).toContain('hidden lg:table-cell');
    expect(cells[6].className).toContain('hidden xl:table-cell');

    const toggle = within(cells[0]).getByRole('button', { name: 'More details for Sofia · Sofia' });
    expect(toggle.className).not.toContain('hidden');
    const details = document.getElementById(toggle.getAttribute('aria-controls'));
    expect(details.hidden).toBe(true);

    fireEvent.click(toggle);
    expect(details.hidden).toBe(false);
    const shown = within(details).getAllByRole('term').map((term) => [term.textContent, term.nextElementSibling.textContent, term.parentElement.className]);
    expect(shown).toEqual([
      ['Evening: milked by', 'Not recorded', 'min-w-0'],
      ['Evening: recorded by', 'WhatsApp', 'min-w-0'],
      ['Morning', '—', 'min-w-0 min-[1120px]:hidden'],
      ['Evening', '6.5', 'min-w-0 min-[1120px]:hidden'],
      ['Status', 'Flagged', 'min-w-0 lg:hidden'],
      ['vs 7-day Avg', '−2.1 L', 'min-w-0 xl:hidden'],
      ['Cow', 'Sofia · Sofia', 'min-w-0 xl:hidden'],
    ]);

    fireEvent.click(toggle);
    expect(details.hidden).toBe(true);
  });

  it('shows the milker’s name, and "Not recorded" without one, never who entered it (BR-033)', async () => {
    api.listDailyYield.mockResolvedValue(list([cowDay('Joyce', '2026-11-15', { Morning: record('n', 'Morning', { milker_name: 'Wanjiru Kamau', recorded_by_name: 'Kiprop' }) })]));
    renderLog();
    const details = await openDetails(await screen.findByRole('table'), 'Joyce');
    expect(termsOf(details).slice(0, 2)).toEqual([['Morning: milked by', 'Wanjiru Kamau'], ['Morning: recorded by', 'Kiprop']]);
  });

  it('cuts a long cow name short below 1280 px, with the full name on hover and in the row’s details', async () => {
    const long = 'Nyokabi wa Mlima Kenya Mkubwa';
    api.listDailyYield.mockResolvedValue(list([cowDay(long, '2026-11-15', { Morning: record('l', 'Morning') })]));
    renderLog();
    const table = await screen.findByRole('table');
    const link = await within(table).findByRole('link', { name: `${long} · ${long}` });
    expect(link.className).toContain('truncate');
    expect(link.className).toContain('focus-visible:whitespace-normal');
    // From 1280 px up every column fits: the name wraps, never "…".
    expect(link.className).toContain('xl:whitespace-normal');
    expect(link.className).toContain('break-words');
    expect([...link.querySelectorAll('.whitespace-nowrap')].map((span) => span.textContent)).toEqual([`· ${long}`]);
    expect(link.getAttribute('title')).toBe(`${long} · ${long}`);

    const details = await openDetails(table, long);
    const cow = within(details).getByText('Cow');
    expect(cow.nextElementSibling.textContent).toBe(`${long} · ${long}`);
    expect(cow.parentElement.className).toBe('min-w-0 xl:hidden');
    expect(cow.nextElementSibling.className).toContain('break-words');
  });

  it('never breaks the cow’s tag in the row’s details or the phone sheet; the name may wrap', async () => {
    const long = 'Nyokabi wa Mlima Kenya Mkubwa Sana';
    api.listDailyYield.mockResolvedValue(list([cowDay(long, '2026-11-15', { Morning: record('t', 'Morning') }, { cow_tag: 'SF-009' })]));
    renderLog();
    const label = `${long} · SF-009`;
    const link = await within(await screen.findByRole('table')).findByRole('link', { name: label });

    const toggle = within(link.closest('tr')).getByRole('button', { name: `More details for ${label}` });
    fireEvent.click(toggle);
    const inDetails = within(document.getElementById(toggle.getAttribute('aria-controls'))).getByText('Cow').nextElementSibling;
    expect(inDetails.textContent).toBe(label);
    expect([...inDetails.querySelectorAll('.whitespace-nowrap')].map((span) => span.textContent)).toEqual(['· SF-009']);
    expect(inDetails.className).toContain('break-words');

    fireEvent.click(await within(phoneList()).findByRole('button', { name: new RegExp(`^${long} SF-009`) }));
    const sheet = await screen.findByRole('dialog');
    const inSheet = within(sheet).getByText('Cow').nextElementSibling;
    expect(inSheet.textContent).toBe(label);
    expect([...inSheet.querySelectorAll('.whitespace-nowrap')].map((span) => span.textContent)).toEqual(['· SF-009']);
  });

  it('gives phones one card per cow-day in the same Year → Month → Day groups, with the backend’s totals', async () => {
    renderLog();
    await screen.findByRole('table');
    const phone = phoneList();
    expect(phone.className).toBe('md:hidden');
    const card = await within(phone).findByRole('button', { name: /^Joyce Joyce, 11\.0 litres, Morning 6\.0 · Evening 5\.0$/ });
    const groups = within(phone).getAllByRole('button', { expanded: true }).map((button) => button.getAttribute('aria-label'));
    // Group entries stay a count of records.
    expect(groups).toEqual(['2026, 3 entries, 17.5 L', 'November, 3 entries, 17.5 L', 'Sun 15 Nov, 3 entries, 17.5 L']);
    expect(card.textContent).toContain('Morning 6.0 · Evening 5.0');
    expect(card.textContent).toContain('11.0 L');
  });

  it('marks the farm’s current day as Today', async () => {
    api.listDailyYield.mockResolvedValue(list([cowDay('Neema', '2026-11-16', { Morning: record('t1', 'Morning') }), ...novemberDays]));
    api.getGroupTotals.mockResolvedValue({ groups: [
      { level: 'year', key: '2026', label: '2026', litres: '22.5', entries: 4 },
      { level: 'month', key: '2026-11', parent: '2026', label: 'November', litres: '22.5', entries: 4 },
      { level: 'day', key: '2026-11-16', parent: '2026-11', litres: '5.0', entries: 1 },
      { level: 'day', key: '2026-11-15', parent: '2026-11', litres: '17.5', entries: 3 },
    ] });
    renderLog();
    await screen.findByRole('table');
    const todayGroup = await within(phoneList()).findByRole('button', { name: /^Mon 16 Nov, Today, 1 entry/ });
    expect(todayGroup.textContent).toContain('Today');
    expect(within(phoneList()).getByRole('button', { name: /^Sun 15 Nov, 3 entries/ }).textContent).not.toContain('Today');
  });

  it('takes Today from the list’s own meta.farm_today over the session’s (BR-035)', async () => {
    api.listDailyYield.mockResolvedValue(list([cowDay('Neema', '2026-11-17', { Morning: record('t2', 'Morning') }), ...novemberDays], '2026-11-17'));
    api.getGroupTotals.mockResolvedValue({ groups: [
      { level: 'year', key: '2026', label: '2026', litres: '22.5', entries: 4 },
      { level: 'month', key: '2026-11', parent: '2026', label: 'November', litres: '22.5', entries: 4 },
      { level: 'day', key: '2026-11-17', parent: '2026-11', litres: '5.0', entries: 1 },
      { level: 'day', key: '2026-11-15', parent: '2026-11', litres: '17.5', entries: 3 },
    ] });
    renderLog();
    await screen.findByRole('table');
    expect(await within(phoneList()).findByRole('button', { name: /^Tue 17 Nov, Today, 1 entry/ })).toBeTruthy();
  });

  it('badges only the exceptions on phone cards, from the day’s status', async () => {
    const day = (cow, status) => cowDay(cow, '2026-11-15', { Morning: record(cow, 'Morning', { status }) }, { status });
    api.listDailyYield.mockResolvedValue(list([day('Verified', 'VERIFIED'), day('Pending', 'RECORDED'), day('Flagged', 'FLAGGED'), day('Isolated', 'ISOLATED')]));
    renderLog();
    await screen.findByRole('table');
    const phone = phoneList();
    const badgeOf = async (cow) => (await within(phone).findByRole('button', { name: new RegExp(`^${cow} ${cow}`) })).querySelector('.rounded-full');
    expect(await badgeOf('Verified')).toBeNull();
    expect((await badgeOf('Pending')).className).toContain('border-ink-400');
    expect((await badgeOf('Pending')).textContent).toBe('Pending');
    expect((await badgeOf('Flagged')).className).toContain('bg-ink-900');
    expect((await badgeOf('Isolated')).textContent).toBe('Kept apart');
  });

  it('offers to clear the filters when nothing matches them', async () => {
    api.listDailyYield.mockResolvedValue(list([]));
    api.getGroupTotals.mockResolvedValue({ groups: [] });
    renderLog('/operations/yield?session=Morning');
    const clear = (await screen.findAllByRole('button', { name: 'Clear filters' }))[0];
    expect(screen.getAllByText('No milk log entries match the selected filters.').length).toBeGreaterThan(0);
    fireEvent.click(clear);
    await waitFor(() => expect(api.listDailyYield).toHaveBeenLastCalledWith(novemberParams));
  });

  it('lists each recorded session’s actions in the ⋮ menu, with the session in the label', async () => {
    auth.currentUser = { ...auth.currentUser, capabilities: ['production.yield.verify'] };
    api.listDailyYield.mockResolvedValue(list([cowDay('Joyce', '2026-11-15', {
      Morning: record('y0', 'Morning', { status: 'RECORDED' }),
      Evening: record('y1', 'Evening'),
    }, { status: 'RECORDED' })]));
    renderLog();
    const cells = await cellsOf(await screen.findByRole('table'), 'Joyce');
    fireEvent.click(within(cells[cells.length - 1]).getByRole('button', { name: 'Milk actions for Joyce · Joyce' }));
    const items = screen.getAllByRole('menuitem').map((item) => item.textContent);
    // Verify only where the session isn't verified yet.
    expect(items).toEqual(['Verify Morning', 'Edit Morning', 'Delete Morning', 'Edit Evening', 'Delete Evening', 'Milk history']);

    await act(async () => { fireEvent.click(screen.getByRole('menuitem', { name: 'Verify Morning' })); });
    expect(api.verifyYield).toHaveBeenCalledWith('y0');
  });

  it('opens a cow-day’s sheet with one section per session and its actions, and closes with Escape', async () => {
    renderLog();
    const rowButton = await within(phoneList()).findByRole('button', { name: /^Sofia Sofia, 6\.5 litres, Evening 6\.5, Flagged$/ });
    expect(within(rowButton).getByText('▼', { exact: false })).toBeTruthy();
    expect(rowButton.textContent).toContain('2.1 L · drop');

    rowButton.focus();
    fireEvent.click(rowButton);
    const sheet = await screen.findByRole('dialog', { name: 'Sofia · Sofia' });
    expect(within(sheet).getByText('Sun 15 Nov 2026')).toBeTruthy();
    expect(within(sheet).getByText('Day total')).toBeTruthy();
    expect(within(sheet).getByText('vs 7-day avg 8.6 L')).toBeTruthy();

    // Only the recorded session has a section.
    expect(within(sheet).getAllByRole('region').map((section) => section.getAttribute('aria-label'))).toEqual(['Evening · 06:10']);
    const evening = within(sheet).getByRole('region', { name: 'Evening · 06:10' });
    expect(termsOf(evening)).toEqual([['Litres', '6.5'], ['Status', 'Flagged'], ['Milked by', 'Not recorded'], ['Recorded by', 'WhatsApp']]);
    expect(within(evening).getByRole('button', { name: 'Edit Evening' })).toBeTruthy();
    expect(within(evening).getByRole('button', { name: 'Delete Evening' })).toBeTruthy();
    // Verify needs production.yield.verify, which this user doesn't have.
    expect(within(evening).queryByRole('button', { name: 'Verify Evening' })).toBeNull();
    expect(within(sheet).getByRole('link', { name: 'Milk history' }).getAttribute('href')).toBe('/operations/animal/Sofia/milk-history');

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(rowButton);
  });

  it('closes the details from the backdrop and from ✕', async () => {
    renderLog();
    const rowButton = await within(phoneList()).findByRole('button', { name: /^Joyce Joyce/ });
    fireEvent.click(rowButton);
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    fireEvent.click(rowButton);
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(dialog.previousElementSibling);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('shows the status of a day that needs action under the cow’s name while the Status column is hidden (900 px)', async () => {
    const day = (cow, status) => cowDay(cow, '2026-11-15', { Morning: record(cow, 'Morning', { status }) }, { status });
    api.listDailyYield.mockResolvedValue(list([day('Verified', 'VERIFIED'), day('Pending', 'RECORDED'), day('Flagged', 'FLAGGED'), day('Isolated', 'ISOLATED')]));
    renderLog();
    const table = await screen.findByRole('table');
    const onRow = async (cow) => (await cellsOf(table, cow))[1].querySelector('.lg\\:hidden');
    const flagged = await onRow('Flagged');
    expect(flagged.textContent).toBe('Flagged');
    expect(flagged.firstChild.className).toContain('text-danger-900');
    expect((await onRow('Isolated')).textContent).toBe('Kept apart');
    expect(await onRow('Verified')).toBeNull();
    expect(await onRow('Pending')).toBeNull();
    expect((await cellsOf(table, 'Verified'))[1].textContent).toBe('Verified · Verified');
  });

  it('shows "Same as milker" only when the backend says the recorder is the milker', async () => {
    api.listDailyYield.mockResolvedValue(list([cowDay('Joyce', '2026-11-15', { Morning: record('s', 'Morning', { recorded_by_name: 'Wanjiru', recorded_by_is_milker: true }) })]));
    renderLog();
    const details = await openDetails(await screen.findByRole('table'), 'Joyce');
    expect(within(details).getByText('Morning: recorded by').nextElementSibling.textContent).toBe('Same as milker');
    fireEvent.click(await within(phoneList()).findByRole('button', { name: /^Joyce Joyce/ }));
    expect(within(await screen.findByRole('dialog')).getByText('Same as milker')).toBeTruthy();
  });

  it('keeps the filters in the shared panel: collapsed, counted, and reset together', async () => {
    renderLog('/operations/yield?session=Morning&from=2026-11-01&to=2026-11-07');
    const PANEL = 'Search and filter milk records';
    const toggle = await screen.findByRole('button', { name: `${PANEL} · 2 filters active` });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    await waitFor(() => expect(api.listDailyYield).toHaveBeenCalledWith({ session: 'Morning', date_from: '2026-11-01', date_to: '2026-11-07' }));

    fireEvent.click(toggle);
    const panel = screen.getByRole('region', { name: PANEL });
    expect(within(panel).getByRole('searchbox', { name: 'Search by cow name or ear tag' })).toBeTruthy();
    expect(within(panel).getByRole('combobox', { name: 'Session' }).value).toBe('Morning');
    expect(within(panel).getByRole('button', { name: '01 Nov 2026 – 07 Nov 2026' })).toBeTruthy();
    expect(panel.querySelector('input[type="date"]')).toBeNull();

    fireEvent.click(within(panel).getByRole('button', { name: 'Reset filters' }));
    await waitFor(() => expect(api.listDailyYield).toHaveBeenLastCalledWith(novemberParams));
    expect(within(panel).queryByRole('button', { name: 'Reset filters' })).toBeNull();
  });

  it('puts group totals under Total, the label only over columns that always show', async () => {
    renderLog();
    const table = await screen.findByRole('table');
    const november = (await within(table).findByRole('button', { name: /^November, 3 entries/ })).closest('tr').querySelectorAll('td');
    // Details button and cow: the session columns hide below 1120 px, so they get cells of their own.
    expect(november[0].getAttribute('colspan')).toBe('2');
    expect(november[0].textContent).toContain('3 entries');
    expect(november[1].className).toContain('hidden min-[1120px]:table-cell');
    expect(november[3].textContent).toBe('17.5');
  });

  it('says how many rows are listed out of the backend’s total', async () => {
    renderLog();
    expect(await screen.findByText('Showing all 2 rows (one per cow per day)')).toBeTruthy();
  });

  it('asks for the newest 5 calf feedings and shows the backend’s count and litres for all of them (BR-049)', async () => {
    api.listMilkDispositionsWithTotals.mockResolvedValue({
      items: [{ id: 'd1', date: '2026-11-11', calfId: 9, calfName: 'Success', calfTag: 'S-009', liters: 4, notes: '' }],
      count: 148,
      totalLitres: 371.5,
    });
    renderLog();
    const calves = await screen.findByRole('region', { name: 'Recent calf milk allocations' });
    expect(await within(calves).findByText('148 feedings · 371.5 L allocated')).toBeTruthy();
    expect(api.listMilkDispositionsWithTotals.mock.calls).toEqual([[{ limit: 5 }]]);
  });

  it('shows the latest calf feedings with the backend’s count, and "—" for litres it didn’t send', async () => {
    renderLog();
    const calves = await screen.findByRole('region', { name: 'Recent calf milk allocations' });
    expect(await within(calves).findByText('53 feedings · — allocated')).toBeTruthy();
    expect(within(calves).getAllByRole('link', { name: 'Success · S-009' })).toHaveLength(2);
    expect(calves.querySelector('table').parentElement.className).toBe('hidden overflow-x-auto md:block');
  });

  it('never asks for the herd until the calf-feeding form opens (the offline prefetch is the layout’s)', async () => {
    renderLog();
    await rowOf(await screen.findByRole('table'), 'Joyce');
    await waitFor(() => expect(api.listMilkDispositionsWithTotals).toHaveBeenCalled());
    expect(api.herdList).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Feed Calf' }));
    await waitFor(() => expect(api.herdList).toHaveBeenCalledTimes(1));
  });

  it('still reads an older one-day link (?date=)', async () => {
    renderLog('/operations/yield?date=2026-11-10');
    await waitFor(() => expect(api.listDailyYield).toHaveBeenCalledWith({ date_from: '2026-11-10', date_to: '2026-11-10' }));
  });
});

describe('Production Log: Verify', () => {
  const recordedDay = () => cowDay('Joyce', '2026-11-15', {
    Morning: record('y0', 'Morning', { status: 'RECORDED' }),
    Evening: record('y1', 'Evening'),
  }, { status: 'RECORDED' });
  const verifiedAt = '2026-11-15T05:00:00+00:00';
  // The verify answer (BR-047): the record, who verified it and its cow-day's status after it.
  const verifyAnswer = (extra = {}) => ({
    ...record('y0', 'Morning', { verified_by: 9, verified_at: verifiedAt }),
    verified_by_name: 'Wanjiru Kamau', day_status: 'VERIFIED', bucket: { day: '2026-11-15' }, ...extra,
  });

  beforeEach(() => {
    auth.currentUser = { ...auth.currentUser, capabilities: ['production.yield.verify'] };
    api.listDailyYield.mockImplementation(() => Promise.resolve(list([recordedDay()])));
  });

  it('shows the session Verified on tap, busy until the server answers, then the server’s time and verifier; reads only the counts again', async () => {
    let answer;
    api.verifyYield.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    renderLog();
    const card = await within(phoneList()).findByRole('button', { name: /^Joyce Joyce, / });
    fireEvent.click(card);
    const sheet = await screen.findByRole('dialog', { name: 'Joyce · Joyce' });
    const morning = within(sheet).getByRole('region', { name: 'Morning · 06:10' });
    expect(termsOf(morning)).toContainEqual(['Status', 'Pending']);

    fireEvent.click(within(morning).getByRole('button', { name: 'Verify Morning' }));

    // At once: the session reads Verified, its Verify is gone and the cow-day is busy.
    await waitFor(() => expect(termsOf(morning)).toContainEqual(['Status', 'Verified']));
    expect(within(morning).queryByRole('button', { name: 'Verify Morning' })).toBeNull();
    expect(card.getAttribute('aria-busy')).toBe('true');
    // No time is shown before the server sends it.
    expect(termsOf(morning).map(([term]) => term)).not.toContain('Verified');

    await act(async () => { answer(verifyAnswer()); });

    await waitFor(() => expect(card.getAttribute('aria-busy')).toBeNull());
    expect(termsOf(morning)).toContainEqual(['Verified', 'Sun 15 Nov 2026 · 08:00']);
    expect(termsOf(morning)).toContainEqual(['Verified by', 'Wanjiru Kamau']);
    // One click, two requests: verify and the counts. No list is read again; the litres totals don't change.
    await waitFor(() => expect(api.dailyYieldTotals).toHaveBeenCalledTimes(2));
    expect(api.verifyYield).toHaveBeenCalledTimes(1);
    expect(api.listDailyYield.mock.calls).toEqual([[novemberParams]]);
    expect(api.getGroupTotals).toHaveBeenCalledTimes(1);
    expect(api.getPeriodSummary).toHaveBeenCalledTimes(1);
  });

  it('marks the table row busy and turns its menu off while verifying, then shows the server’s day status and verified time', async () => {
    let answer;
    api.verifyYield.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    renderLog();
    const table = await screen.findByRole('table');
    const cells = await cellsOf(table, 'Joyce');
    const menu = within(cells[cells.length - 1]).getByRole('button', { name: 'Milk actions for Joyce · Joyce' });
    fireEvent.click(menu);
    await act(async () => { fireEvent.click(screen.getByRole('menuitem', { name: 'Verify Morning' })); });

    const row = await rowOf(table, 'Joyce');
    expect(row.getAttribute('aria-busy')).toBe('true');
    expect(menu.disabled).toBe(true);

    await act(async () => { answer(verifyAnswer()); });
    await waitFor(() => expect(row.getAttribute('aria-busy')).toBeNull());
    expect(menu.disabled).toBe(false);
    expect(within(row).getByText('Verified')).toBeTruthy();
    const details = termsOf(await openDetails(table, 'Joyce'));
    expect(details).toContainEqual(['Morning: verified', 'Sun 15 Nov 2026 · 08:00']);
    expect(details).toContainEqual(['Morning: verified by', 'Wanjiru Kamau']);
  });

  it('takes the row’s status from the answer’s day_status, never from the sessions', async () => {
    // Both sessions end up verified, yet the server says the day is still flagged.
    api.verifyYield.mockResolvedValue(verifyAnswer({ day_status: 'FLAGGED' }));
    renderLog();
    const table = await screen.findByRole('table');
    const cells = await cellsOf(table, 'Joyce');
    expect(cells[5].textContent).toBe('Pending');
    fireEvent.click(within(cells[cells.length - 1]).getByRole('button', { name: 'Milk actions for Joyce · Joyce' }));
    await act(async () => { fireEvent.click(screen.getByRole('menuitem', { name: 'Verify Morning' })); });

    await waitFor(async () => expect((await cellsOf(table, 'Joyce'))[5].textContent).toBe('Flagged'));
  });

  it('shows no "Verified by" when the server sends no name, in the sheet and the row’s details', async () => {
    api.verifyYield.mockResolvedValue(verifyAnswer({ verified_by_name: null }));
    renderLog();
    const table = await screen.findByRole('table');
    const cells = await cellsOf(table, 'Joyce');
    fireEvent.click(within(cells[cells.length - 1]).getByRole('button', { name: 'Milk actions for Joyce · Joyce' }));
    await act(async () => { fireEvent.click(screen.getByRole('menuitem', { name: 'Verify Morning' })); });
    await waitFor(async () => expect((await cellsOf(table, 'Joyce'))[5].textContent).toBe('Verified'));

    const details = termsOf(await openDetails(table, 'Joyce'));
    expect(details).toContainEqual(['Morning: verified', 'Sun 15 Nov 2026 · 08:00']);
    expect(details.map(([term]) => term)).not.toContain('Morning: verified by');
    fireEvent.click(await within(phoneList()).findByRole('button', { name: /^Joyce Joyce, / }));
    const morning = within(await screen.findByRole('dialog', { name: 'Joyce · Joyce' })).getByRole('region', { name: 'Morning · 06:10' });
    expect(termsOf(morning)).toContainEqual(['Verified', 'Sun 15 Nov 2026 · 08:00']);
    expect(termsOf(morning).map(([term]) => term)).not.toContain('Verified by');
  });

  it('puts the session back with the usual message when verifying fails', async () => {
    const refusal = Object.assign(new Error('boom'), { response: { status: 409, data: {} } });
    api.verifyYield.mockRejectedValue(refusal);
    renderLog();
    fireEvent.click(await within(phoneList()).findByRole('button', { name: /^Joyce Joyce, / }));
    const morning = within(await screen.findByRole('dialog', { name: 'Joyce · Joyce' })).getByRole('region', { name: 'Morning · 06:10' });

    fireEvent.click(within(morning).getByRole('button', { name: 'Verify Morning' }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Couldn’t verify this milk record. Try again.'));
    expect(refusal.response.status).toBe(409);
    expect(termsOf(morning)).toContainEqual(['Status', 'Pending']);
    expect(within(morning).getByRole('button', { name: 'Verify Morning' })).toBeTruthy();
    expect(api.listDailyYield).toHaveBeenCalledTimes(1);
  });

  it('opens with one request per endpoint and range: the rows of the newest month only', async () => {
    renderLog();
    await within(phoneList()).findByRole('button', { name: /^Joyce Joyce, / });
    await waitFor(() => expect(api.getPeriodSummary).toHaveBeenCalled());

    expect(api.listDailyYield.mock.calls).toEqual([[novemberParams]]);
    expect(api.dailyYieldTotals.mock.calls).toEqual([[yearParams]]);
    expect(api.getGroupTotals.mock.calls).toEqual([[{ ...yearParams, levels: 'year,month,day' }]]);
    expect(api.getPeriodSummary.mock.calls).toEqual([[{ ...yearParams, period: 'year', anchor: '2026-01-01' }]]);
    expect(api.listMilkDispositionsWithTotals).toHaveBeenCalledTimes(1);
    expect(api.verifyYield).not.toHaveBeenCalled();
  });

  it('reads the counts once and no list for two cows verified together', async () => {
    const sofiaDay = () => cowDay('Sofia', '2026-11-15', { Evening: record('y2', 'Evening', { status: 'RECORDED' }) }, { status: 'RECORDED' });
    api.listDailyYield.mockImplementation(() => Promise.resolve(list([recordedDay(), sofiaDay()])));
    const answers = {};
    api.verifyYield.mockImplementation((id) => new Promise((resolve) => { answers[id] = resolve; }));
    renderLog();
    const table = await screen.findByRole('table');
    const verifyFrom = async (cow, item) => {
      const cells = await cellsOf(table, cow);
      fireEvent.click(within(cells[cells.length - 1]).getByRole('button', { name: `Milk actions for ${cow} · ${cow}` }));
      await act(async () => { fireEvent.click(screen.getByRole('menuitem', { name: item })); });
    };

    await verifyFrom('Joyce', 'Verify Morning');
    await verifyFrom('Sofia', 'Verify Evening');
    await act(async () => { answers.y0(verifyAnswer()); });
    await act(async () => { answers.y2({ ...sofiaDay().sessions.Evening, status: 'VERIFIED', day_status: 'VERIFIED', bucket: { day: '2026-11-15' } }); });

    await waitFor(() => expect((document.querySelectorAll('tr[aria-busy]')).length).toBe(0));
    await waitFor(() => expect(api.dailyYieldTotals).toHaveBeenCalledTimes(2));
    expect(api.verifyYield).toHaveBeenCalledTimes(2);
    expect(api.listDailyYield.mock.calls).toEqual([[novemberParams]]);
    expect(api.getGroupTotals).toHaveBeenCalledTimes(1);
    expect(api.getPeriodSummary).toHaveBeenCalledTimes(1);
  });
});

describe('Production Log: rows a month at a time', () => {
  const octoberParams = { date_from: '2026-10-01', date_to: '2026-10-31' };
  const octoberDay = () => cowDay('Neema', '2026-10-30', { Morning: record('y9', 'Morning', { status: 'RECORDED' }) }, { status: 'RECORDED' });
  const withOctober = { groups: [
    { level: 'year', key: '2026', label: '2026', litres: '22.5', entries: 4 },
    { level: 'month', key: '2026-11', parent: '2026', label: 'November', litres: '17.5', entries: 3 },
    { level: 'month', key: '2026-10', parent: '2026', label: 'October', litres: '5.0', entries: 1 },
    { level: 'day', key: '2026-11-15', parent: '2026-11', litres: '17.5', entries: 3 },
    { level: 'day', key: '2026-10-30', parent: '2026-10', litres: '5.0', entries: 1 },
  ] };
  const monthRows = (novemberItems) => (params) => Promise.resolve(list(
    params.date_from === '2026-10-01' ? [octoberDay()] : params.date_from === '2026-11-01' ? novemberItems() : [],
  ));

  beforeEach(() => {
    api.getGroupTotals.mockResolvedValue(withOctober);
    api.listDailyYield.mockImplementation(monthRows(() => novemberDays));
  });

  const openOctober = async (table) => {
    fireEvent.click(await within(table).findByRole('button', { name: /^October, / }));
    fireEvent.click(await within(table).findByRole('button', { name: /^Fri 30 Oct, / }));
    return rowOf(table, 'Neema');
  };

  it('reads an older month once, when it is opened; its header comes from the group totals', async () => {
    renderLog();
    const table = await screen.findByRole('table');
    await rowOf(table, 'Joyce');
    expect(within(table).getByRole('button', { name: /^October, 1 entry/ })).toBeTruthy();
    expect(api.listDailyYield.mock.calls).toEqual([[novemberParams]]);

    await openOctober(table);
    expect(api.listDailyYield.mock.calls).toEqual([[novemberParams], [octoberParams]]);

    // Closed and opened again: the month read is reused.
    fireEvent.click(within(table).getByRole('button', { name: /^October, / }));
    fireEvent.click(within(table).getByRole('button', { name: /^October, / }));
    await rowOf(table, 'Neema');
    expect(api.listDailyYield.mock.calls).toEqual([[novemberParams], [octoberParams]]);
  });

  it('opens on the newest month with records when the range’s last month has none', async () => {
    api.getGroupTotals.mockResolvedValue({ groups: withOctober.groups.filter((group) => !group.key.startsWith('2026-11')) });
    api.listDailyYield.mockImplementation(monthRows(() => []));
    renderLog();
    const table = await screen.findByRole('table');
    await rowOf(table, 'Neema');
    expect(screen.queryByText(/No milk recorded yet/i)).toBeNull();
    expect(api.listDailyYield.mock.calls).toEqual([[novemberParams], [octoberParams]]);
  });

  it('verifies a record with two months on screen: reads no list again, the other month is left as it was', async () => {
    auth.currentUser = { ...auth.currentUser, capabilities: ['production.yield.verify'] };
    const recordedJoyce = () => cowDay('Joyce', '2026-11-15', { Morning: record('y0', 'Morning', { status: 'RECORDED' }) }, { status: 'RECORDED' });
    api.listDailyYield.mockImplementation(monthRows(() => [recordedJoyce()]));
    api.verifyYield.mockResolvedValue({ ...record('y0', 'Morning', { verified_at: '2026-11-15T05:00:00+00:00' }), day_status: 'VERIFIED', bucket: { day: '2026-11-15' } });
    renderLog();
    const table = await screen.findByRole('table');
    const neemaBefore = (await openOctober(table)).textContent;

    const cells = await cellsOf(table, 'Joyce');
    fireEvent.click(within(cells[cells.length - 1]).getByRole('button', { name: 'Milk actions for Joyce · Joyce' }));
    await act(async () => { fireEvent.click(screen.getByRole('menuitem', { name: 'Verify Morning' })); });

    await waitFor(() => expect([...(document.querySelectorAll('tr[aria-busy]'))]).toHaveLength(0));
    await waitFor(async () => expect((await cellsOf(table, 'Joyce'))[5].textContent).toBe('Verified'));
    expect(api.listDailyYield.mock.calls).toEqual([[novemberParams], [octoberParams]]);
    expect((await rowOf(table, 'Neema')).textContent).toBe(neemaBefore);
    await waitFor(() => expect(api.dailyYieldTotals).toHaveBeenCalledTimes(2));
  });
});
