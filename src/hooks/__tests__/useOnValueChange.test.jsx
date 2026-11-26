import React, { useState } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useOnValueChange } from '../useOnValueChange';

void React;
afterEach(cleanup);

function Draft({ source }) {
  const [text, setText] = useState(source);
  const [changes, setChanges] = useState(0);
  useOnValueChange(source, (next) => {
    setText(next);
    setChanges((count) => count + 1);
  });
  return <p>{`${text} (${changes})`}</p>;
}

describe('useOnValueChange', () => {
  it('follows a new value in the same render, and not on the first one', () => {
    const { rerender } = render(<Draft source="Neema" />);
    expect(screen.getByText('Neema (0)')).toBeTruthy();

    rerender(<Draft source="Neema" />);
    expect(screen.getByText('Neema (0)')).toBeTruthy();

    rerender(<Draft source="Zawadi" />);
    expect(screen.getByText('Zawadi (1)')).toBeTruthy();
  });
});
