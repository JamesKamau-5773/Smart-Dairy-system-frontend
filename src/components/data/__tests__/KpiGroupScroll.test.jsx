import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import KpiGroup from '../KpiGroup';

const rows = [
  { variant: 'default', items: [{ key: 'a', label: 'Total sales', render: (v) => v.a }, { key: 'b', label: 'Costs', render: (v) => v.b }] },
  { variant: 'emphasis', items: [{ key: 'c', label: 'Customer credit', render: (v) => v.c }] },
];

afterEach(cleanup);

describe('KpiGroup scroll layout (phones)', () => {
  it('puts every figure in one row that scrolls sideways', () => {
    render(<MemoryRouter><KpiGroup label="Totals" rows={rows} values={{ a: '1', b: '2', c: '3' }} loadState="ready" layout="scroll" /></MemoryRouter>);
    const lists = screen.getByRole('region', { name: 'Totals' }).querySelectorAll('dl');
    expect(lists).toHaveLength(1);
    expect(lists[0].className).toContain('overflow-x-auto');
    expect(lists[0].querySelectorAll('dt')).toHaveLength(3);
    expect(screen.getByText('Customer credit')).toBeTruthy();
  });
});
