import { useState } from 'react';

/**
 * Runs `onChange(value, previous)` during render when `value` changes (by Object.is), so state
 * that follows a prop is adjusted before the screen paints instead of in an effect a render
 * later (https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes).
 * It doesn't run on the first render: start the state from the same value instead.
 * `onChange` may only set state of the calling component.
 */
export function useOnValueChange(value, onChange) {
  const [previous, setPrevious] = useState(value);
  if (!Object.is(previous, value)) {
    setPrevious(value);
    onChange(value, previous);
  }
}
