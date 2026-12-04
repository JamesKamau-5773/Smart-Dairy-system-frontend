/**
 * Shares one follow-up run between overlapping jobs with the same key. Each job calls
 * `join(key)` when it starts and `leave(key, { needsRun })` when it ends. When the last job that
 * joined leaves, `run(key)` runs once if any of them asked for it, and every job's `leave`
 * resolves when that run has finished. A job that joins after the run started belongs to a new
 * batch, so it gets a run of its own (that run starts after its own job ended). `run` handles
 * its own errors.
 */
export function createKeyedBatch(run) {
  const batches = new Map();

  const join = (key) => {
    let batch = batches.get(key);
    if (!batch) {
      let finish;
      const done = new Promise((resolve) => { finish = resolve; });
      batch = { members: 0, needsRun: false, done, finish };
      batches.set(key, batch);
    }
    batch.members += 1;
  };

  const leave = (key, { needsRun = false } = {}) => {
    const batch = batches.get(key);
    if (!batch) return Promise.resolve();
    batch.needsRun ||= needsRun;
    batch.members -= 1;
    if (batch.members === 0) {
      batches.delete(key);
      // `run` reports its own failures; the jobs only wait for it to end.
      Promise.resolve()
        .then(() => (batch.needsRun ? run(key) : undefined))
        .catch(() => {})
        .finally(batch.finish);
    }
    return batch.done;
  };

  return { join, leave };
}
