import apiClient, { createIdempotencyKey } from './apiClient';
import { buildProductionYieldPayload, getApiErrorMessage } from './backendApi';
import { getApiErrorCode, isSubscriptionRefusal } from './apiErrors';
import { enqueueRequest, getAll, heldReason, HOLD_REASON, QUEUE_STATUS, remove, update } from './offlineMutationStore';
import { isFarmWritable } from './subscription';

const BASE_RETRY_DELAY_MS = 2000;
const MAX_RETRY_DELAY_MS = 5 * 60 * 1000;

/**
 * Fired after a flush the server answered (changes saved, held or refused), whatever started it
 * (back online, the retry timer, "Send now", the sign-out prompt, signing in): `detail` is
 * `{ synced, refused }`. QueryProvider refreshes on it, so lists show the server's state.
 */
export const QUEUE_ANSWERED_EVENT = 'offlineQueue:answered';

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

/**
 * Why a refusal holds the change on this phone instead of failing it, or null: the session ended,
 * or the farm is view-only (its subscription code). Neither is the change's fault.
 */
function holdReasonFor(error) {
  if (isSessionEnded(error)) return HOLD_REASON.SIGN_IN;
  if (isSubscriptionRefusal(error)) return getApiErrorCode(error);
  return null;
}

async function markFailure(entry, error) {
  const status = error?.response?.status;
  const code = getApiErrorCode(error);
  const attempts = entry.attempts + 1;
  const heldFor = holdReasonFor(error);
  if (heldFor) {
    // Not the change: it stays on this phone, unsent, with its key and no retry timer, until the
    // reason is gone (resumeHeld). It never counts as needing attention. Its words come from
    // `heldFor` when shown, in the language of the moment.
    await update({
      ...entry,
      attempts,
      status: QUEUE_STATUS.HELD,
      heldFor,
      nextAttemptAt: null,
      lastError: { status: status ?? null, code: code ?? null, occurredAt: new Date().toISOString() },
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
  // Changes the server answered but did not save (held or needing attention).
  let refused = 0;
  try {
    for (const entry of entries) {
      if (!isDue(entry)) continue;
      try {
        await apiClient.request({ ...entry.request, skipOfflineQueue: true });
        await remove(entry.id);
        synced += 1;
      } catch (error) {
        await markFailure(entry, error);
        if (error?.response) refused += 1;
        // No connection, no session or a view-only farm: the rest would fail the same way.
        if (!error?.response || holdReasonFor(error)) break;
      }
    }
    if (synced + refused > 0) {
      window.dispatchEvent(new CustomEvent(QUEUE_ANSWERED_EVENT, { detail: { synced, refused } }));
    }
    return { synced, refused, pending: (await getAll()).length };
  } finally {
    emitFlushing(false);
  }
}

/**
 * After the server answers with a session (sign-in, or any /me read): held changes whose reason is
 * gone go back to PENDING with the same key, and are sent straight away when online. A sign-in hold
 * ends with any session; a subscription hold only when that session shows the farm writable.
 * @param {object} user The session the server just answered with.
 */
async function resumeHeld(user) {
  const writable = isFarmWritable(user);
  const released = (await getAll()).filter((entry) => {
    const reason = heldReason(entry);
    return reason === HOLD_REASON.SIGN_IN || (reason !== null && writable);
  });
  if (released.length === 0) return { synced: 0 };
  await Promise.all(released.map((entry) => update({ ...entry, status: QUEUE_STATUS.PENDING, heldFor: null, nextAttemptAt: null })));
  return navigator.onLine ? flush() : { synced: 0 };
}

export default {
  enqueue,
  enqueueRequest,
  getAll,
  remove,
  flush,
  resumeHeld,
};
