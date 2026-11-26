import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import ExpandableRow from '../ExpandableRow';
import { TableHead, cellClass, collapsibleColumns, widestVisibleFrom } from '../DataTable';

void React;
afterEach(cleanup);

const columns = [
  { id: 'lead', header: '' },
  { id: 'name', header: 'Name', render: (row) => row.name },
  { id: 'kind', header: 'Kind', visibleFrom: 'lg', render: (row) => row.kind },
  { id: 'owner', header: <span className="sr-only">Owner</span>, detailLabel: 'Owner', visibleFrom: 'xl', render: (row) => row.owner },
  { id: 'menu', header: 'Menu', render: () => '⋮' },
];

const renderTable = (cols = columns) => render(
  <table>
    <TableHead columns={cols} />
    <tbody>
      <ExpandableRow columns={cols} row={{ name: 'Joyce', kind: 'Morning', owner: 'Wanjiru' }} toggleColumnId="lead" toggleLabel="More details for Joyce" />
    </tbody>
  </table>,
);

describe('DataTable column visibility', () => {
  it('hides a column’s <col>, header and cells below its visibleFrom width', () => {
    expect(cellClass({ visibleFrom: 'xl' })).toContain('hidden xl:table-cell');
    expect(cellClass({})).not.toContain('hidden');
    renderTable();
    expect([...document.querySelectorAll('col')].map((col) => col.className)).toEqual(['', '', 'hidden lg:table-column', 'hidden xl:table-column', '']);
    expect(screen.getByRole('columnheader', { name: 'Kind' }).className).toContain('hidden lg:table-cell');
  });

  it('knows which columns fold and the width from which all of them show', () => {
    expect(collapsibleColumns(columns).map((column) => column.id)).toEqual(['kind', 'owner']);
    expect(widestVisibleFrom(columns)).toBe('xl');
    expect(widestVisibleFrom([{ id: 'a' }, { id: 'b', visibleFrom: 'nope' }])).toBeNull();
  });

  it('lets a long header wrap only when the column asks for it', () => {
    renderTable([{ id: 'a', header: 'Short' }, { id: 'b', header: 'A much longer header', wrapHeader: true }]);
    expect(screen.getByRole('columnheader', { name: 'Short' }).className).toContain('whitespace-nowrap');
    expect(screen.getByRole('columnheader', { name: 'A much longer header' }).className).toContain('break-words');
  });
});

describe('ExpandableRow', () => {
  it('renders each column’s value in its own cell, and the details button in the toggle column', () => {
    renderTable();
    const cells = screen.getAllByRole('cell');
    expect([...cells].slice(1, 5).map((cell) => cell.textContent)).toEqual(['Joyce', 'Morning', 'Wanjiru', '⋮']);
    expect(within(cells[0]).getByRole('button', { name: 'More details for Joyce' }).className).toContain('xl:hidden');
  });

  it('opens and closes the details from the keyboard, announcing the state', async () => {
    const user = userEvent.setup();
    renderTable();
    const toggle = screen.getByRole('button', { name: 'More details for Joyce' });
    const details = document.getElementById(toggle.getAttribute('aria-controls'));
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(details.hidden).toBe(true);

    await user.tab();
    expect(document.activeElement).toBe(toggle);
    await user.keyboard('{Enter}');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(details.hidden).toBe(false);
    await user.keyboard(' ');
    expect(details.hidden).toBe(true);
  });

  it('lists the folded columns by name, each hiding once its column shows', async () => {
    renderTable();
    await userEvent.setup().click(screen.getByRole('button', { name: 'More details for Joyce' }));
    const details = screen.getByRole('button', { name: 'More details for Joyce' }).closest('tbody').querySelectorAll('tr')[1];
    const terms = within(details).getAllByRole('term');
    expect(terms.map((term) => [term.textContent, term.nextElementSibling.textContent])).toEqual([['Kind', 'Morning'], ['Owner', 'Wanjiru']]);
    expect(terms.map((term) => term.parentElement.className)).toEqual(['min-w-0 lg:hidden', 'min-w-0 xl:hidden']);
    expect(details.className).toContain('xl:hidden');
  });

  it('spans its details only across the columns that always show, so it never adds a column', async () => {
    renderTable();
    const toggle = screen.getByRole('button', { name: 'More details for Joyce' });
    expect(document.getElementById(toggle.getAttribute('aria-controls')).querySelector('td').getAttribute('colspan')).toBe('3');
  });

  it('always offers the details for a showInDetails column, in the form renderDetail gives', async () => {
    const withName = columns.map((column) => (column.id === 'name'
      ? { ...column, render: (row) => `${row.name.slice(0, 3)}…`, showInDetails: true, renderDetail: (row) => row.name }
      : column));
    renderTable(withName);
    const toggle = screen.getByRole('button', { name: 'More details for Joyce' });
    expect(toggle.className).not.toContain('hidden');
    await userEvent.setup().click(toggle);
    const details = document.getElementById(toggle.getAttribute('aria-controls'));
    expect(details.className).not.toContain('hidden');
    const name = within(details).getByText('Name');
    expect(name.nextElementSibling.textContent).toBe('Joyce');
    expect(name.parentElement.className).toBe('min-w-0');
    expect(within(details).getAllByRole('term').map((term) => term.textContent)).toEqual(['Name', 'Kind', 'Owner']);
  });

  it('has no button or details when no column folds', () => {
    renderTable(columns.map(({ visibleFrom, ...column }) => (void visibleFrom, column)));
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getAllByRole('row')).toHaveLength(2);
  });
});
