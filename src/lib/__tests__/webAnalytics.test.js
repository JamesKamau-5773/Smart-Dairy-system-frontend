import { describe, expect, it } from 'vitest';
import { anonymousUrl, startWebAnalytics } from '../webAnalytics';

describe('anonymousUrl', () => {
  it('replaces record ids and tokens in the path', () => {
    expect(anonymousUrl('https://www.maziwasmart.co.ke/herd/1234/breeding')).toBe('https://www.maziwasmart.co.ke/herd/:id/breeding');
    expect(anonymousUrl('https://www.maziwasmart.co.ke/s/3f2b8c1d-9a7e-4b6f-8c2d-1e0f9a8b7c6d')).toBe('https://www.maziwasmart.co.ke/s/:id');
    expect(anonymousUrl('https://www.maziwasmart.co.ke/statement/Abc_def-1234567890xyzQ')).toBe('https://www.maziwasmart.co.ke/statement/:id');
  });

  it('keeps readable paths and only the utm_* query parameters', () => {
    expect(anonymousUrl('https://www.maziwasmart.co.ke/features/milk-records?utm_source=whatsapp&token=secret&fbclid=x#faq'))
      .toBe('https://www.maziwasmart.co.ke/features/milk-records?utm_source=whatsapp');
    expect(anonymousUrl('https://www.maziwasmart.co.ke/claim-account?token=abc')).toBe('https://www.maziwasmart.co.ke/claim-account');
  });
});

describe('startWebAnalytics', () => {
  it('does nothing outside a production build', () => {
    expect(startWebAnalytics({ enabled: false })).toBe(false);
    expect(document.querySelector('script[src*="/_vercel/"]')).toBeNull();
  });
});
