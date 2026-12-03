import { afterEach, describe, expect, it, vi } from 'vitest';
import { notifySubscriptionRefusal } from '../demoRefusal';
import { ACCESS_REFUSED_EVENT, DEMO_REFUSED_EVENT, SUBSCRIPTION_REFUSED_EVENT } from '../sessionEvents';

const refusal = (status, code) => ({ response: { status, data: { code, error: 'raw', details: { status: 'NOT_STARTED' } } } });

describe('notifySubscriptionRefusal', () => {
  const seen = [];
  const listen = (name) => {
    const handler = (event) => seen.push([name, event.detail]);
    window.addEventListener(name, handler);
    return () => window.removeEventListener(name, handler);
  };
  let stop = [];
  afterEach(() => {
    stop.forEach((fn) => fn());
    stop = [];
    seen.length = 0;
    vi.restoreAllMocks();
  });

  it.each([[403, 'SUBSCRIPTION_NOT_STARTED'], [402, 'SUBSCRIPTION_READ_ONLY']])('fires only the subscription event for %s %s', (status, code) => {
    stop = [SUBSCRIPTION_REFUSED_EVENT, ACCESS_REFUSED_EVENT, DEMO_REFUSED_EVENT].map(listen);
    notifySubscriptionRefusal(refusal(status, code));
    expect(seen).toEqual([[SUBSCRIPTION_REFUSED_EVENT, { code }]]);
  });

  it('fires nothing for a plain 403 or a network failure', () => {
    stop = [listen(SUBSCRIPTION_REFUSED_EVENT)];
    notifySubscriptionRefusal(refusal(403, 'FORBIDDEN'));
    notifySubscriptionRefusal(new Error('Network Error'));
    expect(seen).toEqual([]);
  });
});
