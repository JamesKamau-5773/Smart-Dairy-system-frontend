import localforage from 'localforage';
import { readActiveSession } from './sessionStore';

const store = localforage.createInstance({
  name: 'jivu',
  storeName: 'offline_mutations',
});

/**
 * Where a queued change stands. PENDING is sent on the next flush (once its retry time comes);
 * HELD was refused for a reason that is not the change's (`heldFor`, HOLD_REASON) and waits on
 * this phone, untried and with its Idempotency-Key, until that reason is gone; NEEDS_ATTENTION
 * was refused for its content and needs the farmer.
 */
export const QUEUE_STATUS = Object.freeze({
  PENDING: 'PENDING',
  HELD: 'HELD',
  NEEDS_ATTENTION: 'NEEDS_ATTENTION',
});

/**
 * Why a HELD change waits. SIGN_IN: the session ended (401), released once the server accepts a
 * session again. The subscription reasons are the backend's codes for a view-only farm (402
 * SUBSCRIPTION_READ_ONLY, 403 SUBSCRIPTION_NOT_STARTED), released once a session read shows the
 * farm writable. Both refusals come before idempotency, so the same key saves it once.
 */
export const HOLD_REASON = Object.freeze({
  SIGN_IN: 'SIGN_IN',
  SUBSCRIPTION_READ_ONLY: 'SUBSCRIPTION_READ_ONLY',
  SUBSCRIPTION_NOT_STARTED: 'SUBSCRIPTION_NOT_STARTED',
});

// Changes stored before HELD existed waited for a sign-in under their own status.
const LEGACY_AWAITING_SIGN_IN = 'AWAITING_SIGN_IN';
const readEntry = (entry) => (entry?.status === LEGACY_AWAITING_SIGN_IN
  ? { ...entry, status: QUEUE_STATUS.HELD, heldFor: HOLD_REASON.SIGN_IN }
  : entry);

/** The reason a change is held, or null when it is not held. */
export const heldReason = (entry) => (entry?.status === QUEUE_STATUS.HELD ? (entry.heldFor ?? HOLD_REASON.SIGN_IN) : null);

function emitUpdated() {
  window.dispatchEvent(new CustomEvent('offlineQueue:updated'));
}

function activeScope() {
  const session = readActiveSession();
  if (!session) return null;
  return {
    actorId: String(session.id ?? session.user_id ?? session.identifier ?? ''),
    tenantId: String(session.tenant_id ?? ''),
    farmId: String(session.farm_id ?? ''),
  };
}

function matchesScope(entry, scope) {
  return Boolean(scope)
    && entry.scope.actorId === scope.actorId
    && entry.scope.tenantId === scope.tenantId
    && entry.scope.farmId === scope.farmId;
}

function createId() {
  return globalThis.crypto?.randomUUID?.()
    ?? `oq_${Date.now()}_${Math.floor(Math.random() * 1000000)}`;
}

export function isSerializablePayload(data) {
  if (data instanceof FormData || data instanceof Blob || data instanceof ArrayBuffer) return false;
  try {
    JSON.stringify(data ?? null);
    return true;
  } catch {
    return false;
  }
}

export async function enqueueRequest({ method, url, data, headers = {} }) {
  const scope = activeScope();
  if (!scope?.actorId || !scope?.tenantId) {
    throw new Error('An authenticated offline session is required.');
  }
  if (!isSerializablePayload(data)) {
    throw new Error('This request contains data that cannot be stored offline.');
  }

  const id = createId();
  const idempotencyKey = headers['Idempotency-Key'] ?? `offline:${scope.actorId}:${id}`;
  const entry = {
    id,
    version: 2,
    scope,
    request: {
      method: method.toUpperCase(),
      url,
      data: data ?? null,
      headers: { 'Idempotency-Key': idempotencyKey },
    },
    status: QUEUE_STATUS.PENDING,
    attempts: 0,
    createdAt: new Date().toISOString(),
    nextAttemptAt: null,
    lastError: null,
  };
  await store.setItem(id, entry);
  emitUpdated();
  return entry;
}

export async function getAll({ allScopes = false } = {}) {
  const entries = [];
  const scope = activeScope();
  await store.iterate((entry) => {
    if (allScopes || matchesScope(entry, scope)) entries.push(readEntry(entry));
  });
  return entries.sort((left, right) => left.createdAt.localeCompare(right.createdAt));
}

export async function update(entry) {
  await store.setItem(entry.id, entry);
  emitUpdated();
  return entry;
}

export async function remove(id) {
  await store.removeItem(id);
  emitUpdated();
}

export async function clearCurrentScope() {
  const entries = await getAll();
  await Promise.all(entries.map((entry) => store.removeItem(entry.id)));
  emitUpdated();
}