import React from 'react';
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

void React;

const flush = vi.hoisted(() => vi.fn());
vi.mock('../../lib/offlineQueue', () => ({ default: { flush } }));
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ currentUser: null }) }));

const { QueryProvider, queryClient } = await import('../QueryProvider');

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('QueryProvider: queued changes the server answered', () => {
  it.each([
    ['saved', { synced: 1, refused: 0 }, true],
    ['held or refused', { synced: 0, refused: 1 }, true],
    ['not reached', { synced: 0, refused: 0 }, false],
  ])('%s → lists are read again: %s', async (_label, result, refreshes) => {
    vi.stubGlobal('indexedDB', {});
    flush.mockResolvedValue(result);
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries').mockResolvedValue();

    render(<QueryProvider><p>app</p></QueryProvider>);

    await waitFor(() => expect(flush).toHaveBeenCalled());
    // Let the provider act on the flush's answer before looking.
    await flush.mock.results[0].value;
    await new Promise((resolve) => { setTimeout(resolve, 0); });
    expect(invalidate.mock.calls.length > 0).toBe(refreshes);
  });
});
