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

  it('shows nothing for any other state, or before subscriptions start', () => {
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
