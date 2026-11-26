import apiClient, { createIdempotencyKey } from './apiClient';
import { buildProductionYieldPayload, getApiErrorMessage } from './backendApi';
import { getApiErrorCode } from './apiErrors';
import { enqueueRequest, getAll, QUEUE_STATUS, remove, update } from './offlineMutationStore';
import { commonCopy } from '../i18n/common';

const BASE_RETRY_DELAY_MS = 2000;
const MAX_RETRY_DELAY_MS = 5 * 60 * 1000;

function emitFlushing(value) {
  window.dispatchEvent(new CustomEvent('offlineQueue:flushing', { detail: value }));
}

function retryDelay(attempts) {
  return Math.min(BASE_RETRY_DELAY_MS * (2 ** Math.max(attempts - 1, 0)), MAX_RETRY_DELAY_MS);
}

/**
 * Queues one milk log for sending later.
 * @param {object} item The milk log (cow, amount, session, milking date).
 * @param {{ idempotencyKey?: string }} [options] The key of the submission being queued.
 *   Pass it when the same submission may already have reached the server (e.g. a request
 *   that failed without a response), so the backend saves it only once. Without it, a new
 *   key is made: every new queued log gets its own, even for the same cow/date/session.
 * @returns {Promise<string>} The queue entry id.
 */
async function enqueue(item, { idempotencyKey } = {}) {
  const payload = buildProductionYieldPayload(item);
  const entry = await enqueueRequest({
    method: 'POST',
    url: '/production/yield',
    data: payload,
    // The stored request keeps this key for every retry.
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
  });
  return entry.id;
}

// A 401 is always the session, never the change (UNAUTHENTICATED, whatever its reason).
const isSessionEnded = (error) => error?.response?.status === 401 || getApiErrorCode(error) === 'UNAUTHENTICATED';

async function markFailure(entry, error) {
  const status = error?.response?.status;
  const code = getApiErrorCode(error);
  const attempts = entry.attempts + 1;
  if (isSessionEnded(error)) {
    // The session ended, not the change: it stays on this phone, unsent and untried, until the
    // farmer signs in again (resumeAfterSignIn). It never counts as needing attention.
    await update({
      ...entry,
      attempts,
      status: QUEUE_STATUS.AWAITING_SIGN_IN,
      nextAttemptAt: null,
      lastError: { status: status ?? null, code, message: commonCopy.queue.awaitingSignIn, occurredAt: new Date().toISOString() },
    });
    return;
  }
  const isRetryable = !status || status >= 500 || code === 'IDEMPOTENCY_IN_PROGRESS';
  await update({
    ...entry,
    attempts,
    status: isRetryable ? QUEUE_STATUS.PENDING : QUEUE_STATUS.NEEDS_ATTENTION,
    nextAttemptAt: isRetryable
      ? new Date(Date.now() + retryDelay(attempts)).toISOString()
      : null,
    lastError: {
      status: status ?? null,
      code: code ?? null,
      message: getApiErrorMessage(error, 'Could not sync this change. Tap “Sync now” to retry.'),
      occurredAt: new Date().toISOString(),
    },
  });
}

let activeFlush = null;

// Online events, the retry timer and "Sync now" can all ask for a flush at once;
// share one run so the same entry is never sent twice in parallel.
function flush() {
  activeFlush ??= runFlush().finally(() => { activeFlush = null; });
  return activeFlush;
}

const isDue = (entry) => entry.status === QUEUE_STATUS.PENDING
  && !(entry.nextAttemptAt && Date.parse(entry.nextAttemptAt) > Date.now());

async function runFlush() {
  const entries = await getAll();
  if (!navigator.onLine || !entries.some(isDue)) return { synced: 0, pending: entries.length };
  emitFlushing(true);
  let synced = 0;
  try {
    for (const entry of entries) {
      if (!isDue(entry)) continue;
      try {
        await apiClient.request({ ...entry.request, skipOfflineQueue: true });
        await remove(entry.id);
        synced += 1;
      } catch (error) {
        await markFailure(entry, error);
        // No connection, or no session: the rest would fail the same way.
        if (!error?.response || isSessionEnded(error)) break;
      }
    }
    return { synced, pending: (await getAll()).length };
  } finally {
    emitFlushing(false);
  }
}

/**
 * After the server accepts a session again (sign-in, or /me confirming the saved one): changes
 * that were waiting for it go back to PENDING, and are sent straight away when online.
 */
async function resumeAfterSignIn() {
  const waiting = (await getAll()).filter((entry) => entry.status === QUEUE_STATUS.AWAITING_SIGN_IN);
  if (waiting.length === 0) return { synced: 0 };
  await Promise.all(waiting.map((entry) => update({ ...entry, status: QUEUE_STATUS.PENDING, nextAttemptAt: null })));
  return navigator.onLine ? flush() : { synced: 0 };
}

export default {
  enqueue,
  enqueueRequest,
  getAll,
  remove,
  flush,
  resumeAfterSignIn,
};
