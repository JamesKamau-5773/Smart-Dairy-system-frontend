import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CooperativeAdminOnboardingPage from '../CooperativeAdminOnboardingPage';

const onboarding = vi.hoisted(() => ({ inviteMember: vi.fn(), importMembersCsv: vi.fn() }));
const auth = vi.hoisted(() => ({ currentUser: null }));
vi.mock('../../../lib/backendApi', async (importOriginal) => ({ ...(await importOriginal()), onboardingApi: onboarding }));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => auth }));

const admin = { id: 1, role: 'FARM_ADMIN', capabilities: ['members.invite'], assignable_roles: ['FARMER', 'FARM_HAND', 'FARM_MANAGER'] };
const apiError = (data) => Object.assign(new Error('400'), { response: { status: 400, headers: {}, data } });

describe('Member onboarding', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.currentUser = admin;
  });
  afterEach(cleanup);

  it('offers the session’s assignable_roles, farm hand first chosen (BR-037)', () => {
    render(<CooperativeAdminOnboardingPage />);
    const [roleSelect] = screen.getAllByLabelText(/^Role/);
    expect([...roleSelect.options].map((option) => option.value)).toEqual(['FARMER', 'FARM_HAND', 'FARM_MANAGER']);
    expect(roleSelect.value).toBe('FARM_HAND');
  });

  it('shows a phone number given as the name under the name (NAME_IS_PHONE, BR-033)', async () => {
    onboarding.inviteMember.mockRejectedValue(apiError({ code: 'NAME_IS_PHONE', error: 'x', fields: { full_name: 'is_phone' } }));
    render(<CooperativeAdminOnboardingPage />);
    fireEvent.change(screen.getByLabelText(/^Full name/), { target: { value: '0712345678' } });
    fireEvent.change(screen.getByLabelText(/^Phone number/), { target: { value: '0712345678' } });
    await act(async () => { fireEvent.submit(screen.getByLabelText(/^Full name/).closest('form')); });

    expect(screen.getByText('Enter a name, not a phone number.')).toBeTruthy();
    expect(screen.getByLabelText(/^Full name/).getAttribute('aria-invalid')).toBe('true');
  });

  it('lists the CSV rows the backend didn’t add, in its words', async () => {
    onboarding.importMembersCsv.mockResolvedValue({
      created_count: 2,
      error_count: 2,
      errors: [
        { row: 3, code: 'NAME_IS_PHONE', error: 'full_name must be a name, not a phone number.' },
        { row: 5, error: 'phone_number must be a valid phone number.' },
      ],
    });
    render(<CooperativeAdminOnboardingPage />);
    const file = new File(['full_name,phone_number\n'], 'members.csv', { type: 'text/csv' });
    fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [file] } });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Import CSV members' })); });

    // Each row's role comes from the file: no default role is offered or sent (BR-043).
    expect(onboarding.importMembersCsv).toHaveBeenCalledWith(file);
    expect(screen.queryByLabelText(/Default role/)).toBeNull();
    expect(screen.getByText('Added 2 members. 2 rows weren’t added:')).toBeTruthy();
    expect(screen.getByText('Row 3: Enter a name, not a phone number.')).toBeTruthy();
    expect(screen.getByText('Row 5: phone_number must be a valid phone number.')).toBeTruthy();
  });

  it('invites with the phone alone: email is optional, as on the backend', async () => {
    onboarding.inviteMember.mockResolvedValue({ invite_url: 'https://example.test/claim-account?token=t' });
    render(<CooperativeAdminOnboardingPage />);
    const email = screen.getByLabelText('Email (optional)');
    expect(email.required).toBe(false);
    fireEvent.change(screen.getByLabelText(/^Full name/), { target: { value: 'Achieng Otieno' } });
    fireEvent.change(screen.getByLabelText(/^Phone number/), { target: { value: '0712345678' } });
    await act(async () => { fireEvent.submit(email.closest('form')); });

    expect(onboarding.inviteMember).toHaveBeenCalledWith(expect.objectContaining({ full_name: 'Achieng Otieno', phone_number: '254712345678', email: undefined }));
  });
});
