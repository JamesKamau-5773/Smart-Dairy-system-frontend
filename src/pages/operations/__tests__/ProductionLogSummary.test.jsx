import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import YieldLog from '../productionLog';

void React;
afterEach(cleanup);
// jsdom has no CSS.escape; the browser's is used to find the day to scroll to.
globalThis.CSS ??= { escape: (value) => value };
Element.prototype.scrollIntoView ??= () => {};

const api = vi.hoisted(() => ({ listYield: vi.fn(), getPeriodSummary: vi.fn(), getGroupTotals: vi.fn(), yieldTotals: vi.fn(), listMilkDispositionsWithTotals: vi.fn() }));

vi.mock('../../../hooks/useTenant', () => ({ useTenant: () => ({ tenantId: 'tenant_1', farmId: 'farm_1' }) }));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => ({ currentUser: { id: 1, role: 'FARMER' } }) }));
vi.mock('../../../lib/localDate', async (importOriginal) => ({ ...(await importOriginal()), todayLocalIso: () => '2026-11-16', farmToday: () => '2026-11-16' }));
vi.mock('../../../lib/backendApi', async (importOriginal) => {
  const actual = await importOriginal();
  const resolvesEmpty = () => vi.fn().mockResolvedValue([]);
  return {
    ...actual,
    productionApi: {
      listYield: api.listYield,
      getPeriodSummary: api.getPeriodSummary,
      getGroupTotals: api.getGroupTotals,
      yieldTotals: api.yieldTotals,
      listMilkDispositionsWithTotals: api.listMilkDispositionsWithTotals,
      listMilkDispositions: resolvesEmpty(),
      deleteYield: resolvesEmpty(),
      verifyYield: resolvesEmpty(),
    },
    safetyApi: { activeHardlocks: resolvesEmpty() },
    herdApi: { list: resolvesEmpty() },
  };
});

const row = (id, day, cow, extra = {}) => ({ id, cow_tag: cow, cow_name: cow, amount: '5.0', session: 'Evening', status: 'VERIFIED', milker_name: null, created_by: 'Wanjiru', bucket: { year: '2026', month: day.slice(0, 7), day }, ...extra });
const novemberRows = [
  row('y1', '2026-11-15', 'Joyce'),
  row('y2', '2026-11-15', 'Sofia', { session: 'Midday', amount: '6.5', status: 'FLAGGED', vs_avg_litres: '-2.1', significant_drop: true, recorded_via: 'whatsapp' }),
];

const renderLog = (path = '/operations/yield') => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter initialEntries={[path]}><YieldLog /></MemoryRouter>
  </QueryClientProvider>,
);

const yearParams = { date_from: '2026-01-01', date_to: '2026-11-16' };

beforeEach(() => {
  vi.clearAllMocks();
  api.listYield.mockResolvedValue(novemberRows);
  api.getGroupTotals.mockResolvedValue({ groups: [
    { level: 'year', key: '2026', label: '2026', litres: '11.5', entries: 2 },
    { level: 'month', key: '2026-11', parent: '2026', label: 'November', litres: '11.5', entries: 2 },
    { level: 'day', key: '2026-11-15', parent: '2026-11', litres: '11.5', entries: 2 },
  ] });
  api.getPeriodSummary.mockResolvedValue({ label: '2026', current: { litres: '3761.0', entries: 563, avg_litres_per_day: '11.8' } });
  api.yieldTotals.mockResolvedValue({ totalRecords: 2, totalLitres: 11.5, verified: 560, pending: 1, flagged: 2, isolated: 0 });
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

describe('Production Log', () => {
  it('shows the backend’s total volume and status counts for the same filters as the table', async () => {
    renderLog();
    const tiles = await screen.findByRole('region', { name: 'Milk totals' });
    await within(tiles).findByText('3,761.0');
    expect(within(tiles).getAllByRole('term').map((term) => term.textContent))
      .toEqual(['Total Volume', 'Verified Entries', 'Pending Entries', 'Flagged Entries']);
    expect(within(tiles).getAllByRole('definition').map((value) => value.textContent)).toEqual(['3,761.0L', '560', '1', '2']);

    expect(api.listYield).toHaveBeenCalledWith(yearParams);
    expect(api.yieldTotals).toHaveBeenCalledWith(yearParams);
    expect(api.getGroupTotals).toHaveBeenCalledWith({ ...yearParams, levels: 'year,month,day' });
    expect(api.getPeriodSummary).toHaveBeenCalledWith({ ...yearParams, period: 'year', anchor: '2026-01-01' });
  });

  it('shows "—" for a count the backend didn’t send, never a zero', async () => {
    api.yieldTotals.mockResolvedValue({ totalRecords: null, totalLitres: null, verified: null, pending: null, flagged: null, isolated: null });
    renderLog();
    const tiles = await screen.findByRole('region', { name: 'Milk totals' });
    await waitFor(() => expect(within(tiles).getAllByRole('definition')[1].textContent).toBe('—'));
  });

  it('shows each milking’s session and litres, as the backend sends one row per milking', async () => {
    renderLog();
    const table = await screen.findByRole('table');
    expect(within(table).getAllByRole('columnheader').map((th) => th.textContent)).toEqual(
      ['', 'Cow', 'Session', 'Litres', 'Status', 'vs 7-day Avg', 'Actions'],
    );

    const evening = await cellsOf(table, 'Joyce');
    expect([...evening].slice(2, 6).map((td) => td.textContent)).toEqual(['Evening', '5.0', 'Verified', '—']);
    // The Cow cell is the name alone: no decorative mark before it.
    expect(evening[1].firstChild.firstChild.tagName).toBe('A');
    expect(evening[1].querySelector('[aria-hidden="true"]')).toBeNull();

    const midday = await cellsOf(table, 'Sofia');
    expect([...midday].slice(2, 6).map((td) => td.textContent)).toEqual(['Afternoon', '6.5', 'Flagged', '−2.1 L']);
    // Exceptions are strong; a significant drop is red. Plain text, no icon.
    expect(midday[4].firstChild.className).toContain('text-danger-900');
    expect(midday[4].querySelector('svg')).toBeNull();
    expect(midday[5].firstChild.className).toContain('text-danger-900');
  });

  it('never makes who milked or who recorded a column, at any width; they are in every row’s details', async () => {
    renderLog();
    const table = await screen.findByRole('table');
    // Every <col> and header there is, shown or hidden at some width.
    expect(table.querySelectorAll('col')).toHaveLength(7);
    const headers = within(table).getAllByRole('columnheader').map((th) => th.textContent);
    for (const name of ['Milker', 'Milked by', 'Recorded By', 'Recorded by']) expect(headers).not.toContain(name);
    expect(table.querySelector('tbody td:nth-child(8)')).toBeNull();

    for (const cow of ['Joyce', 'Sofia']) {
      const toggle = within((await cellsOf(table, cow))[0]).getByRole('button', { name: `More details for ${cow} · ${cow}` });
      fireEvent.click(toggle);
      const details = document.getElementById(toggle.getAttribute('aria-controls'));
      const terms = within(details).getAllByRole('term');
      expect(terms.slice(0, 2).map((term) => term.textContent)).toEqual(['Milked by', 'Recorded by']);
      // At every width.
      expect(terms.slice(0, 2).map((term) => term.parentElement.className)).toEqual(['min-w-0', 'min-w-0']);
    }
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
    expect(cols.slice(4, 6)).toEqual(['w-[8.5rem] hidden lg:table-column', 'w-[7rem] hidden min-[1120px]:table-column']);
    const cells = await cellsOf(table, 'Sofia');
    expect(cells[4].className).toContain('hidden lg:table-cell');
    expect(cells[5].className).toContain('hidden min-[1120px]:table-cell');

    const toggle = within(cells[0]).getByRole('button', { name: 'More details for Sofia · Sofia' });
    // Shown at every width: who milked and who recorded are always in the details.
    expect(toggle.className).not.toContain('hidden');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    const details = document.getElementById(toggle.getAttribute('aria-controls'));
    expect(details.hidden).toBe(true);

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(details.hidden).toBe(false);
    const shown = within(details).getAllByRole('term').map((term) => [term.textContent, term.nextElementSibling.textContent, term.parentElement.className]);
    // Who milked and recorded at every width; each column's detail hides once the column
    // shows; the full name hides once every column fits (1120 px), where it wraps instead.
    expect(shown).toEqual([
      ['Milked by', 'Not recorded', 'min-w-0'],
      ['Recorded by', 'WhatsApp', 'min-w-0'],
      ['Status', 'Flagged', 'min-w-0 lg:hidden'],
      ['vs 7-day Avg', '−2.1 L', 'min-w-0 min-[1120px]:hidden'],
      ['Cow', 'Sofia · Sofia', 'min-w-0 min-[1120px]:hidden'],
    ]);

    fireEvent.click(toggle);
    expect(details.hidden).toBe(true);
  });

  it('shows the milker’s name, and "Not recorded" without one, never who entered it (BR-033)', async () => {
    api.listYield.mockResolvedValue([row('n', '2026-11-15', 'Joyce', { milker_name: 'Wanjiru Kamau' })]);
    renderLog();
    const table = await screen.findByRole('table');
    const toggle = within((await cellsOf(table, 'Joyce'))[0]).getByRole('button');
    fireEvent.click(toggle);
    expect(within(document.getElementById(toggle.getAttribute('aria-controls'))).getByText('Milked by').nextElementSibling.textContent).toBe('Wanjiru Kamau');
  });

  it('cuts a long cow name short below 1120 px, with the full name on hover and in the row’s details', async () => {
    const long = 'Nyokabi wa Mlima Kenya Mkubwa';
    api.listYield.mockResolvedValue([row('l', '2026-11-15', long)]);
    renderLog();
    const table = await screen.findByRole('table');
    const link = await within(table).findByRole('link', { name: `${long} · ${long}` });
    expect(link.className).toContain('truncate');
    expect(link.className).toContain('focus-visible:whitespace-normal');
    // From 1120 px up (1440, 1920 …) every column fits: the name wraps, never "…".
    expect(link.className).toContain('min-[1120px]:whitespace-normal');
    expect(link.className).toContain('break-words');
    expect([...link.querySelectorAll('.whitespace-nowrap')].map((span) => span.textContent)).toEqual([`· ${long}`]);
    expect(link.getAttribute('title')).toBe(`${long} · ${long}`);

    const toggle = within(link.closest('tr')).getByRole('button', { name: `More details for ${long} · ${long}` });
    fireEvent.click(toggle);
    const cow = within(document.getElementById(toggle.getAttribute('aria-controls'))).getByText('Cow');
    expect(cow.nextElementSibling.textContent).toBe(`${long} · ${long}`);
    // Wherever the cell can cut it short (below 1120 px), and wrapping rather than cut short.
    expect(cow.parentElement.className).toBe('min-w-0 min-[1120px]:hidden');
    expect(cow.nextElementSibling.className).toContain('break-words');
  });

  it('never breaks the cow’s tag in the row’s details or the phone sheet; the name may wrap', async () => {
    const long = 'Nyokabi wa Mlima Kenya Mkubwa Sana';
    api.listYield.mockResolvedValue([row('t', '2026-11-15', long, { cow_tag: 'SF-009' })]);
    renderLog();
    const label = `${long} · SF-009`;
    const link = await within(await screen.findByRole('table')).findByRole('link', { name: label });

    // Table: the row's details.
    const toggle = within(link.closest('tr')).getByRole('button', { name: `More details for ${label}` });
    fireEvent.click(toggle);
    const inDetails = within(document.getElementById(toggle.getAttribute('aria-controls'))).getByText('Cow').nextElementSibling;
    expect(inDetails.textContent).toBe(label);
    expect([...inDetails.querySelectorAll('.whitespace-nowrap')].map((span) => span.textContent)).toEqual(['· SF-009']);
    expect(inDetails.className).toContain('break-words');

    // Phone: the record sheet's Cow line.
    fireEvent.click(await within(phoneList()).findByRole('button', { name: new RegExp(`^${long} SF-009`) }));
    const sheet = await screen.findByRole('dialog');
    const inSheet = within(sheet).getByText('Cow').nextElementSibling;
    expect(inSheet.textContent).toBe(label);
    expect([...inSheet.querySelectorAll('.whitespace-nowrap')].map((span) => span.textContent)).toEqual(['· SF-009']);
  });

  it('gives phones cards in the same Year → Month → Day groups, with the backend’s totals', async () => {
    renderLog();
    await screen.findByRole('table');
    const phone = phoneList();
    expect(phone.className).toBe('md:hidden');
    const card = await within(phone).findByRole('button', { name: /^Joyce Joyce, 5\.0 litres, Evening$/ });
    const groups = within(phone).getAllByRole('button', { expanded: true }).map((button) => button.getAttribute('aria-label'));
    expect(groups).toEqual(['2026, 2 entries, 11.5 L', 'November, 2 entries, 11.5 L', 'Sun 15 Nov, 2 entries, 11.5 L']);
    expect(card.textContent).toContain('Evening');
    expect(card.textContent).toContain('5.0 L');
  });

  it('marks the farm’s current day as Today', async () => {
    api.listYield.mockResolvedValue([row('t1', '2026-11-16', 'Neema', { session: 'Morning' }), ...novemberRows]);
    api.getGroupTotals.mockResolvedValue({ groups: [
      { level: 'year', key: '2026', label: '2026', litres: '16.5', entries: 3 },
      { level: 'month', key: '2026-11', parent: '2026', label: 'November', litres: '16.5', entries: 3 },
      { level: 'day', key: '2026-11-16', parent: '2026-11', litres: '5.0', entries: 1 },
      { level: 'day', key: '2026-11-15', parent: '2026-11', litres: '11.5', entries: 2 },
    ] });
    renderLog();
    await screen.findByRole('table');
    const todayGroup = await within(phoneList()).findByRole('button', { name: /^Mon 16 Nov, Today, 1 entry/ });
    expect(todayGroup.textContent).toContain('Today');
    expect(within(phoneList()).getByRole('button', { name: /^Sun 15 Nov, 2 entries/ }).textContent).not.toContain('Today');
  });

  it('takes Today from the list’s own meta.farm_today over the session’s (BR-035)', async () => {
    // The farm's midnight passed since the session was read: the list's answer says it is the 17th.
    api.listYield.mockResolvedValue({ items: [row('t2', '2026-11-17', 'Neema', { session: 'Morning' }), ...novemberRows], farmToday: '2026-11-17' });
    api.getGroupTotals.mockResolvedValue({ groups: [
      { level: 'year', key: '2026', label: '2026', litres: '16.5', entries: 3 },
      { level: 'month', key: '2026-11', parent: '2026', label: 'November', litres: '16.5', entries: 3 },
      { level: 'day', key: '2026-11-17', parent: '2026-11', litres: '5.0', entries: 1 },
      { level: 'day', key: '2026-11-15', parent: '2026-11', litres: '11.5', entries: 2 },
    ] });
    renderLog();
    await screen.findByRole('table');
    expect(await within(phoneList()).findByRole('button', { name: /^Tue 17 Nov, Today, 1 entry/ })).toBeTruthy();
  });

  it('badges only the exceptions on phone cards: Pending outlined, Flagged and Isolated solid, Verified none', async () => {
    api.listYield.mockResolvedValue([
      row('v', '2026-11-15', 'Verified'),
      row('p', '2026-11-15', 'Pending', { status: 'RECORDED' }),
      row('f', '2026-11-15', 'Flagged', { status: 'FLAGGED' }),
      row('i', '2026-11-15', 'Isolated', { status: 'ISOLATED' }),
    ]);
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
    api.listYield.mockResolvedValue([]);
    renderLog('/operations/yield?session=Morning');
    const clear = (await screen.findAllByRole('button', { name: 'Clear filters' }))[0];
    expect(screen.getAllByText('No milk log entries match the selected filters.').length).toBeGreaterThan(0);
    fireEvent.click(clear);
    await waitFor(() => expect(api.listYield).toHaveBeenLastCalledWith({ date_from: '2026-01-01', date_to: '2026-11-16' }));
  });

  it('opens a record’s details from its row, and closes them with Escape back to the row', async () => {
    renderLog();
    const rowButton = await within(phoneList()).findByRole('button', { name: /^Sofia Sofia, 6\.5 litres, Afternoon, Flagged$/ });
    expect(within(rowButton).getByText('▼', { exact: false })).toBeTruthy();
    expect(rowButton.textContent).toContain('2.1 L · drop');

    rowButton.focus();
    fireEvent.click(rowButton);
    const sheet = await screen.findByRole('dialog', { name: 'Sofia · Sofia' });
    expect(within(sheet).getByText('Sun 15 Nov 2026 · Afternoon')).toBeTruthy();
    expect(within(sheet).getByText('6.5 L')).toBeTruthy();
    const details = Object.fromEntries(within(sheet).getAllByRole('term').map((term) => [term.textContent, term.nextElementSibling.textContent]));
    expect(details).toEqual({ Cow: 'Sofia · Sofia', Status: 'Flagged', Session: 'Afternoon', 'Milked by': 'Not recorded', 'Recorded by': 'WhatsApp' });
    expect(within(sheet).getByRole('button', { name: 'Edit record' })).toBeTruthy();
    expect(within(sheet).getByRole('link', { name: 'Milk history' }).getAttribute('href')).toBe('/operations/animal/Sofia/milk-history');
    expect(within(sheet).getByRole('button', { name: 'Delete record' })).toBeTruthy();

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

  it('shows the status of a record that needs action under the cow’s name while the Status column is hidden (900 px)', async () => {
    api.listYield.mockResolvedValue([
      row('v', '2026-11-15', 'Verified'),
      row('p', '2026-11-15', 'Pending', { status: 'RECORDED' }),
      row('f', '2026-11-15', 'Flagged', { status: 'FLAGGED' }),
      row('i', '2026-11-15', 'Isolated', { status: 'ISOLATED' }),
    ]);
    renderLog();
    const table = await screen.findByRole('table');
    // Below lg (1024 px) the Status column is hidden; the line under the name hides from lg up.
    const onRow = async (cow) => {
      const cells = await cellsOf(table, cow);
      const toggle = within(cells[0]).getByRole('button');
      expect(document.getElementById(toggle.getAttribute('aria-controls')).hidden).toBe(true);
      return cells[1].querySelector('.lg\\:hidden');
    };
    const flagged = await onRow('Flagged');
    expect(flagged.textContent).toBe('Flagged');
    expect(flagged.firstChild.className).toContain('text-danger-900');
    expect((await onRow('Isolated')).textContent).toBe('Kept apart');
    expect(await onRow('Verified')).toBeNull();
    expect(await onRow('Pending')).toBeNull();
    expect((await cellsOf(table, 'Verified'))[1].textContent).toBe('Verified · Verified');
  });

  it('shows "Same as milker" only when the backend says the recorder is the milker', async () => {
    api.listYield.mockResolvedValue([row('s', '2026-11-15', 'Joyce', { recorded_by_name: 'Wanjiru', recorded_by_is_milker: true })]);
    renderLog();
    // The table row's details, as the phone sheet.
    const toggle = within((await cellsOf(await screen.findByRole('table'), 'Joyce'))[0]).getByRole('button');
    fireEvent.click(toggle);
    expect(within(document.getElementById(toggle.getAttribute('aria-controls'))).getByText('Recorded by').nextElementSibling.textContent).toBe('Same as milker');
    fireEvent.click(await within(phoneList()).findByRole('button', { name: /^Joyce Joyce/ }));
    const sheet = await screen.findByRole('dialog');
    expect(within(sheet).getByText('Same as milker')).toBeTruthy();
  });

  it('keeps the filters in the shared panel: collapsed, counted, and reset together', async () => {
    renderLog('/operations/yield?session=Morning&from=2026-11-01&to=2026-11-07');
    const PANEL = 'Search and filter milk records';
    // Collapsed by default, even with filters in the address; the header counts them.
    const toggle = await screen.findByRole('button', { name: `${PANEL} · 2 filters active` });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    await waitFor(() => expect(api.listYield).toHaveBeenCalledWith({ session: 'Morning', date_from: '2026-11-01', date_to: '2026-11-07' }));

    fireEvent.click(toggle);
    const panel = screen.getByRole('region', { name: PANEL });
    expect(within(panel).getByRole('searchbox', { name: 'Search by cow name or ear tag' })).toBeTruthy();
    expect(within(panel).getByRole('combobox', { name: 'Session' }).value).toBe('Morning');
    expect(within(panel).getByRole('button', { name: '01 Nov 2026 – 07 Nov 2026' })).toBeTruthy();
    expect(panel.querySelector('input[type="date"]')).toBeNull();

    fireEvent.click(within(panel).getByRole('button', { name: 'Reset filters' }));
    await waitFor(() => expect(api.listYield).toHaveBeenLastCalledWith({ date_from: '2026-01-01', date_to: '2026-11-16' }));
    expect(within(panel).queryByRole('button', { name: 'Reset filters' })).toBeNull();
  });

  it('puts group totals under Litres, with the entry count by the label', async () => {
    renderLog();
    const table = await screen.findByRole('table');
    const november = (await within(table).findByRole('button', { name: /^November, 2 entries/ })).closest('tr').querySelectorAll('td');
    // The label spans only columns that always show (details button, cow, session).
    expect(november[0].getAttribute('colspan')).toBe('3');
    expect(november[0].textContent).toContain('2 entries');
    expect(november[1].textContent).toBe('11.5');
  });

  it('says how many records are listed out of the backend’s total', async () => {
    renderLog();
    expect(await screen.findByText('Showing all 2 of 2 records')).toBeTruthy();
  });

  it('shows the latest calf feedings with the backend’s count, and "—" for litres it didn’t send', async () => {
    renderLog();
    const calves = await screen.findByRole('region', { name: 'Recent calf milk allocations' });
    expect(await within(calves).findByText('53 feedings · — allocated')).toBeTruthy();
    // A table from md up and a list on phones: both name the calf.
    expect(within(calves).getAllByRole('link', { name: 'Success · S-009' })).toHaveLength(2);
    expect(calves.querySelector('table').parentElement.className).toBe('hidden overflow-x-auto md:block');
  });

  it('still reads an older one-day link (?date=)', async () => {
    renderLog('/operations/yield?date=2026-11-10');
    await waitFor(() => expect(api.listYield).toHaveBeenCalledWith({ date_from: '2026-11-10', date_to: '2026-11-10' }));
  });
});
