import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import MilkStatusText from '../MilkStatusText';

void React;
afterEach(cleanup);

const shown = (status) => render(<MilkStatusText status={status} />).container.firstChild;

describe('MilkStatusText', () => {
  it('says the status in words, with no icon or border', () => {
    const verified = shown('Verified');
    expect(verified.textContent).toBe('Verified');
    expect(verified.querySelector('svg')).toBeNull();
    expect(verified.className).not.toMatch(/border|rounded|bg-/);
  });

  it('keeps the normal states quiet and makes only the exceptions strong', () => {
    expect(shown('Verified').className).toBe('text-body text-ink-600');
    expect(shown('Pending').className).toBe('text-body text-ink-600');
    expect(shown('Flagged').className).toBe('text-body-strong text-danger-900');
    expect(shown('Isolated').className).toBe('text-body-strong text-ink-900');
    expect(shown('Isolated').textContent).toBe('Kept apart');
  });

  it('shows "—" when the backend sent no status', () => {
    expect(shown(null).textContent).toBe('—');
  });
});
