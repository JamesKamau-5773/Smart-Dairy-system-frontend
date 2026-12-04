import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SubscriptionBanner from '../SubscriptionBanner';
import PhoneVerificationBanner from '../../auth/PhoneVerificationBanner';

void React;

const auth = vi.hoisted(() => ({ currentUser: null }));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => auth }));

const OWNER_TEXT = 'Verify your phone number to start using your farm.';
const MEMBER_TEXT = 'Ask the farm owner to verify their phone number.';

const user = (status, flags) => ({
  id: 1,
  phone_number: '+254712345678',
  subscription: status ? { status } : null,
  account_flags: { needs_phone: false, phone_verified: false, ...flags },
});

const renderShell = () => render(
  <MemoryRouter initialEntries={['/dashboard']}>
    <Routes>
      <Route path="/dashboard" element={<><SubscriptionBanner /><PhoneVerificationBanner /></>} />
      <Route path="/verify-phone" element={<div>Verify phone page</div>} />
    </Routes>
  </MemoryRouter>,
);

describe('SubscriptionBanner (NOT_STARTED)', () => {
  afterEach(() => {
    cleanup();
    sessionStorage.clear();
  });

  it('sends the owner to verify their phone, and hides the phone banner', () => {
    auth.currentUser = user('NOT_STARTED', { is_farm_owner: true });
    renderShell();
    expect(screen.getByText(OWNER_TEXT)).toBeTruthy();
    expect(screen.queryByText(MEMBER_TEXT)).toBeNull();
    expect(screen.queryByRole('button', { name: /Verify now/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Verify phone number' }));
    expect(screen.getByText('Verify phone page')).toBeTruthy();
  });

  it('tells anyone else to ask the owner, with no link, and keeps their phone banner', () => {
    auth.currentUser = user('NOT_STARTED', { is_farm_owner: false });
    renderShell();
    expect(screen.getByText(MEMBER_TEXT)).toBeTruthy();
    expect(screen.queryByText(OWNER_TEXT)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Verify phone number' })).toBeNull();
    expect(screen.getByRole('button', { name: /Verify now/ })).toBeTruthy();
  });

  it('never guesses the owner when the backend does not say: member wording, phone banner kept', () => {
    auth.currentUser = user('NOT_STARTED', {});
    renderShell();
    expect(screen.getByText(MEMBER_TEXT)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Verify now/ })).toBeTruthy();
  });

  it('shows no NOT_STARTED wording in any other state, or before subscriptions start', () => {
    for (const status of [null, 'TRIAL', 'ACTIVE', 'GRACE', 'READ_ONLY', 'EXEMPT']) {
      auth.currentUser = user(status, { is_farm_owner: true });
      renderShell();
      expect(screen.queryByText(OWNER_TEXT)).toBeNull();
      expect(screen.queryByText(MEMBER_TEXT)).toBeNull();
      cleanup();
    }
  });

  it('uses no trial or price words', () => {
    auth.currentUser = user('NOT_STARTED', { is_farm_owner: true });
    renderShell();
    expect(document.body.textContent).not.toMatch(/trial|price|KES|pay/i);
  });
});

describe('SubscriptionBanner (TRIAL, GRACE, READ_ONLY)', () => {
  const PAY = 'subscription.pay';
  const farm = (status, daysLeft, capabilities = []) => ({
    id: 1,
    phone_number: '+254712345678',
    subscription: { status, days_left: daysLeft },
    capabilities,
    account_flags: { needs_phone: false, phone_verified: true },
  });
  const renderAt = (currentUser) => {
    auth.currentUser = currentUser;
    return render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/dashboard" element={<SubscriptionBanner />} />
          <Route path="/settings/subscription" element={<div>Subscription page</div>} />
        </Routes>
      </MemoryRouter>,
    );
  };

  afterEach(cleanup);

  it('shows nothing for ACTIVE, EXEMPT or no subscription', () => {
    for (const user of [farm('ACTIVE', 30, [PAY]), farm('EXEMPT', null), { id: 1, subscription: null }]) {
      const { container } = renderAt(user);
      expect(container.textContent).toBe('');
      cleanup();
    }
  });

  it('keeps a trial with more than 7 days quiet: an info line, no link', () => {
    renderAt(farm('TRIAL', 12, [PAY]));
    expect(screen.getByRole('status').textContent).toContain('12 days left in your free trial.');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('makes a trial with 7 days or fewer prominent, with How to pay for the payer only', () => {
    renderAt(farm('TRIAL', 7, [PAY]));
    expect(screen.getByRole('alert').textContent).toContain('7 days left in your free trial.');
    fireEvent.click(screen.getByRole('button', { name: 'How to pay' }));
    expect(screen.getByText('Subscription page')).toBeTruthy();
    cleanup();
    renderAt(farm('TRIAL', 1));
    expect(screen.getByRole('alert').textContent).toContain('Today is the last day of your free trial.');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('warns in grace that records still save; Renew for the payer, ask the owner otherwise', () => {
    renderAt(farm('GRACE', 3, [PAY]));
    expect(screen.getByRole('alert').textContent).toContain('Records can still be saved for 3 days.');
    expect(screen.getByRole('button', { name: 'Renew' })).toBeTruthy();
    cleanup();
    renderAt(farm('GRACE', 3));
    expect(screen.getByRole('alert').textContent).toContain('Ask the owner to renew.');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('read-only: Renew opens the subscription page for the payer; staff are told to ask the owner', () => {
    renderAt(farm('READ_ONLY', 0, [PAY]));
    expect(screen.getByRole('alert').textContent).toContain('viewed and downloaded, but not changed');
    expect(screen.queryByRole('button', { name: /dismiss|close/i })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Renew' }));
    expect(screen.getByText('Subscription page')).toBeTruthy();
    cleanup();
    renderAt({ ...farm('READ_ONLY', 0), role: 'FARMER' });
    expect(screen.getByRole('alert').textContent).toContain('This farm’s subscription has ended. Ask the owner to renew.');
    expect(screen.queryByRole('button')).toBeNull();
  });
});
