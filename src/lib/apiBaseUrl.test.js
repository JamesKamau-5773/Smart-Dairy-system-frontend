import { describe, expect, it } from 'vitest';
import { hasApi, toApiBaseUrl } from './apiBaseUrl';

describe('toApiBaseUrl', () => {
  it('appends /api when configured with a backend origin', () => {
    expect(toApiBaseUrl('https://smart-farm-erp-backend.onrender.com'))
      .toBe('https://smart-farm-erp-backend.onrender.com/api');
  });

  it('does not duplicate /api when it is already configured', () => {
    expect(toApiBaseUrl('https://smart-farm-erp-backend.onrender.com/api/'))
      .toBe('https://smart-farm-erp-backend.onrender.com/api');
  });
});

describe('hasApi', () => {
  it('is false only for the empty address a preview build without an API gets', () => {
    expect(hasApi('')).toBe(false);
    expect(hasApi('https://api.example.test')).toBe(true);
    expect(hasApi(undefined)).toBe(true); // tests and plain local runs use the local backend
  });
});
