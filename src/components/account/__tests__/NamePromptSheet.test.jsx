import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import NamePromptSheet from '../NamePromptSheet';

const api = vi.hoisted(() => ({ updateProfile: vi.fn() }));
const auth = vi.hoisted(() => ({ currentUser: null, refreshUser: vi.fn() }));
const toast = vi.hoisted(() => Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }));
vi.mock('../../../lib/backendApi', async (importOriginal) => ({ ...(await importOriginal()), authApi: api }));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('react-hot-toast', () => ({ default: toast }));

const nameless = { id: 7, role: 'FARM_HAND', name: null, session_expires_at: '2026-11-27T20:00:00Z', account_flags: { name_required: true } };

const renderSheet = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
    <NamePromptSheet />
  </QueryClientProvider>,
);

describe('NamePromptSheet (account_flags.name_required, BR-033)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    auth.currentUser = nameless;
    auth.refreshUser.mockResolvedValue({ ...nameless, name: 'Achieng Otieno', account_flags: { name_required: false } });
  });
  afterEach(cleanup);

  it('asks only an account the backend flags', () => {
    auth.currentUser = { ...nameless, account_flags: { name_required: false } };
    renderSheet();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('never asks the demo, which can’t save', () => {
    auth.currentUser = { ...nameless, is_demo: true, read_only: true };
    renderSheet();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('saves the name with PATCH /auth/me and reads the account again', async () => {
    api.updateProfile.mockResolvedValue({ name: 'Achieng Otieno', account_flags: { name_required: false } });
    renderSheet();
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: '  Achieng Otieno ' } });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Save name' })); });

    expect(api.updateProfile).toHaveBeenCalledWith({ name: 'Achieng Otieno' });
    await waitFor(() => expect(auth.refreshUser).toHaveBeenCalled());
  });

  it('needs a name, and shows the backend’s refusal of a phone number under it', async () => {
    renderSheet();
    fireEvent.click(screen.getByRole('button', { name: 'Save name' }));
    expect(screen.getByText('Enter your full name.')).toBeTruthy();
    expect(api.updateProfile).not.toHaveBeenCalled();

    api.updateProfile.mockRejectedValue(Object.assign(new Error('400'), { response: { status: 400, headers: {}, data: { code: 'NAME_IS_PHONE', error: 'x', fields: { name: 'is_phone' } } } }));
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: '0712345678' } });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Save name' })); });
    expect(await screen.findByText('Enter a name, not a phone number.')).toBeTruthy();
  });

  it('“Later” hides it until the next sign-in (a new session)', () => {
    const { unmount } = renderSheet();
    fireEvent.click(screen.getByRole('button', { name: 'Later' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    unmount();

    // The same session (a reload, another tab): still hidden.
    renderSheet();
    expect(screen.queryByRole('dialog')).toBeNull();
    cleanup();

    // Signed in again: a new session, asked again.
    auth.currentUser = { ...nameless, session_expires_at: '2026-11-28T08:00:00Z' };
    renderSheet();
    expect(screen.getByRole('dialog', { name: 'Add your name' })).toBeTruthy();
  });
});
