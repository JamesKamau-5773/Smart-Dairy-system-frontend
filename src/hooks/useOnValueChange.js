import { useState } from 'react';

const NOT_SEEN = Symbol('not seen');

/**
 * Runs `onChange(value, previous)` during render when `value` changes (by Object.is), so state
 * that follows a prop is adjusted before the screen paints instead of in an effect a render
 * later (https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes).
 * It doesn't run on the first render (start the state from the same value instead), unless
 * `{ onFirstRender: true }`, for a value whose effect also applied it on mount (data already in
 * the cache). `onChange` may only set state of the calling component.
 */
export function useOnValueChange(value, onChange, { onFirstRender = false } = {}) {
  const [previous, setPrevious] = useState(onFirstRender ? NOT_SEEN : value);
  if (!Object.is(previous, value)) {
    setPrevious(value);
    onChange(value, previous === NOT_SEEN ? undefined : previous);
  }
}
