import { describe, expect, it } from 'vitest';
import { defaultPayPlan, PAY_PLANS, planPrices, prefillPayerPhone } from '../subscriptionPayment';

describe('subscription payment helpers (backend Phase 4)', () => {
  it('offers the two plans the backend sells', () => {
    expect(PAY_PLANS).toEqual(['MONTHLY', 'YEARLY']);
  });

  it('preselects the farm’s last plan, else monthly', () => {
    expect(defaultPayPlan({ last_plan: 'YEARLY' })).toBe('YEARLY');
    expect(defaultPayPlan({ last_plan: null })).toBe('MONTHLY');
    expect(defaultPayPlan({ last_plan: 'WEEKLY' })).toBe('MONTHLY');
    expect(defaultPayPlan(null)).toBe('MONTHLY');
  });

  it('takes each price as the session sent it, never working one out', () => {
    expect(planPrices({ monthly_price_kes: 2500, yearly_price_kes: 25000 })).toEqual({ MONTHLY: 2500, YEARLY: 25000 });
    expect(planPrices({ monthly_price_kes: 2500 })).toEqual({ MONTHLY: 2500, YEARLY: null });
  });

  it('prefills the phone only when the backend says it is verified', () => {
    expect(prefillPayerPhone({ phone_number: '+254712345678', account_flags: { phone_verified: true } })).toBe('+254712345678');
    expect(prefillPayerPhone({ phone_number: '+254712345678', account_flags: { phone_verified: false } })).toBe('');
    expect(prefillPayerPhone({ phone_number: null, account_flags: { phone_verified: true } })).toBe('');
  });
});
