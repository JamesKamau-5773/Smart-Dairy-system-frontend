import { describe, expect, it, vi } from 'vitest';
import { createKeyedBatch } from '../keyedBatch';

describe('createKeyedBatch', () => {
  it('runs once for overlapping jobs with the same key, after the last leaves, and all wait for it', async () => {
    let finishRun;
    const run = vi.fn(() => new Promise((resolve) => { finishRun = resolve; }));
    const batch = createKeyedBatch(run);
    batch.join('d1');
    batch.join('d1');

    let firstDone = false;
    const first = batch.leave('d1', { needsRun: true }).then(() => { firstDone = true; });
    await Promise.resolve();
    expect(run).not.toHaveBeenCalled();

    const second = batch.leave('d1', { needsRun: false });
    await vi.waitFor(() => expect(run).toHaveBeenCalledTimes(1));
    expect(run).toHaveBeenCalledWith('d1');
    expect(firstDone).toBe(false);

    finishRun();
    await Promise.all([first, second]);
    expect(firstDone).toBe(true);
  });

  it('does not run when no job asked for it, and keeps keys apart', async () => {
    const run = vi.fn().mockResolvedValue();
    const batch = createKeyedBatch(run);
    batch.join('d1');
    batch.join('d2');
    await batch.leave('d1');
    await batch.leave('d2', { needsRun: true });
    expect(run.mock.calls).toEqual([['d2']]);
  });

  it('gives a job that joins after the run started a run of its own', async () => {
    const run = vi.fn().mockResolvedValue();
    const batch = createKeyedBatch(run);
    batch.join('d1');
    const first = batch.leave('d1', { needsRun: true });
    batch.join('d1');
    await batch.leave('d1', { needsRun: true });
    await first;
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('lets the jobs go on when the run fails', async () => {
    const batch = createKeyedBatch(vi.fn().mockRejectedValue(new Error('down')));
    batch.join('d1');
    await expect(batch.leave('d1', { needsRun: true })).resolves.toBeUndefined();
  });
});
