import { describe, expect, it } from 'vitest';
import { BANNER_SEVERITY, orderBanners } from '../shellBanners';

const { BLOCKING, WARNING, INFO } = BANNER_SEVERITY;
const ids = (entries) => orderBanners(entries).map((entry) => entry.id);
// The stack's tie order: offline, subscription, demo, phone.
const banners = ({ offline = null, subscription = null, demo = null, phone = null }) => [
  { id: 'offline', notice: offline && { severity: offline } },
  { id: 'subscription', notice: subscription && { severity: subscription } },
  { id: 'demo', notice: demo && { severity: demo } },
  { id: 'phone', notice: phone && { severity: phone } },
];

describe('orderBanners: most serious first, ties in the order given', () => {
  it('a blocking subscription comes before offline', () => {
    expect(ids(banners({ offline: WARNING, subscription: BLOCKING, phone: INFO }))).toEqual(['subscription', 'offline', 'phone']);
  });

  it('offline comes before a subscription warning (same severity: the tie order)', () => {
    expect(ids(banners({ offline: WARNING, subscription: WARNING, phone: INFO }))).toEqual(['offline', 'subscription', 'phone']);
  });

  it('a subscription warning comes before the demo and the phone', () => {
    expect(ids(banners({ subscription: WARNING, demo: INFO, phone: INFO }))).toEqual(['subscription', 'demo', 'phone']);
  });

  it('a quiet trial is info: before the phone by the tie order, after anything more serious', () => {
    expect(ids(banners({ subscription: INFO, phone: INFO }))).toEqual(['subscription', 'phone']);
    expect(ids(banners({ subscription: INFO, offline: INFO }))).toEqual(['offline', 'subscription']);
  });

  it('leaves out banners with nothing to say, and an unknown severity counts as info', () => {
    expect(ids(banners({}))).toEqual([]);
    expect(ids([{ id: 'a', notice: { severity: 'odd' } }, { id: 'b', notice: { severity: WARNING } }])).toEqual(['b', 'a']);
  });
});
