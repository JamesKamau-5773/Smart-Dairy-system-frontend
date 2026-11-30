import { describe, expect, it, vi } from 'vitest';
import { INDEXNOW_KEY } from '../config.js';
import { INDEXNOW_ENDPOINT, indexNowPayload, submitIndexNow } from '../indexNow.js';
import { PAGES } from '../pages.js';

const respond = (status, text = '') => vi.fn().mockResolvedValue({ status, statusText: String(status), text: () => Promise.resolve(text) });

describe('IndexNow', () => {
  it('submits the published URLs with the key and where it is served', () => {
    expect(indexNowPayload()).toEqual({
      host: 'www.maziwasmart.co.ke',
      key: INDEXNOW_KEY,
      keyLocation: `https://www.maziwasmart.co.ke/${INDEXNOW_KEY}.txt`,
      urlList: [
        '/', '/features/milk-records', '/features/milk-drop-alerts', '/features/milk-safety',
        '/features/milk-sales', '/features/breeding-records', '/features/farm-workers',
      ].map((pathname) => `https://www.maziwasmart.co.ke${pathname}`),
    });
  });

  it('includes pages and languages as they are published', () => {
    const pages = PAGES.map((page) => ({ ...page, status: 'published' }));
    expect(indexNowPayload({ pages, publishedLocales: ['en', 'sw'] }).urlList).toHaveLength(PAGES.length * 2);
  });

  it('POSTs JSON to the IndexNow endpoint and reports what was accepted', async () => {
    const send = respond(202);
    await expect(submitIndexNow({ fetch: send })).resolves.toEqual({ status: 202, submitted: 7 });
    const [url, request] = send.mock.calls[0];
    expect(url).toBe(INDEXNOW_ENDPOINT);
    expect(request.method).toBe('POST');
    expect(JSON.parse(request.body).key).toBe(INDEXNOW_KEY);
  });

  it('fails with the status when IndexNow refuses', async () => {
    await expect(submitIndexNow({ fetch: respond(403, 'Key not valid') })).rejects.toThrow(/403.*Key not valid/);
  });
});
