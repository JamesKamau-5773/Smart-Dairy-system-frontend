import { productionApi } from './backendApi';
import { getApiErrorCode } from './apiErrors';
import offlineQueue from './offlineQueue';
import { isQueuedOffline } from './offlinePolicy';
import { reportError } from './telemetry';

/**
 * Saves one new milk record (POST) under its Idempotency-Key, the one way every milk form
 * creates a record. Resolves with what happened:
 *   { status: 'saved', data }   the backend saved it
 *   { status: 'queued' }        kept on this phone; sent when back online
 *   { status: 'duplicate' }     the backend already has this cow and session (DUPLICATE_MILK_ENTRY)
 * Any other error is thrown for the caller to show. When the server didn't answer and apiClient
 * didn't queue it, the request may still have arrived, so it is queued under the same key: the
 * backend then saves it once.
 */
export async function saveMilkEntry(entry, idempotencyKey) {
  try {
    const data = await productionApi.createYield(entry, { headers: { 'Idempotency-Key': idempotencyKey } });
    return isQueuedOffline(data) ? { status: 'queued' } : { status: 'saved', data };
  } catch (error) {
    if (getApiErrorCode(error) === 'DUPLICATE_MILK_ENTRY') return { status: 'duplicate' };
    if (!error?.response) {
      try {
        await offlineQueue.enqueue(entry, { idempotencyKey });
        return { status: 'queued' };
      } catch (queueError) {
        reportError(queueError, { where: 'saveMilkEntry.queue' });
      }
    }
    throw error;
  }
}
