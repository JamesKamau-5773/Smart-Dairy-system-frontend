/**
 * IndexNow (https://www.indexnow.org): tells Bing, Yandex, Seznam, Naver and the other
 * participating engines which public URLs changed. Used by `npm run indexnow` after a deploy.
 */
import { INDEXNOW_KEY, SITE } from './config.js';
import { INDEXNOW_KEY_FILE } from './crawlerFiles.js';
import { indexableVersions, pageUrl } from './pages.js';

export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';

/** The request body: every indexable page in every published language. */
export const indexNowPayload = (options) => ({
  host: new URL(SITE.url).host,
  key: INDEXNOW_KEY,
  keyLocation: `${SITE.url}/${INDEXNOW_KEY_FILE}`,
  urlList: indexableVersions(options).map(({ page, locale }) => pageUrl(page, locale)),
});

/**
 * Submits the payload. 200 and 202 mean accepted; anything else throws with the status.
 * @param {{ fetch?: typeof fetch, payload?: ReturnType<typeof indexNowPayload> }} [options]
 */
export async function submitIndexNow({ fetch: send = globalThis.fetch, payload = indexNowPayload() } = {}) {
  const response = await send(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });
  if (response.status !== 200 && response.status !== 202) {
    throw new Error(`IndexNow answered ${response.status} ${response.statusText}: ${await response.text()}`);
  }
  return { status: response.status, submitted: payload.urlList.length };
}
