import { afterEach, describe, expect, it, vi } from 'vitest';
import apiClient from '../apiClient';
import {
  assignableRoleOptions,
  initialStaffLoginRole,
  staffLoginRoleOptions,
  resolveInviteClaimUrl,
} from '../staffOnboarding';
import { hrApi, normalizeSessionUser, normalizeStaffRecord } from '../backendApi';
import {
  OWNER_ASSIGNABLE_STAFF_ROLES,
  OWNER_ROLE_PAGE_DEFAULTS,
  STAFF_ASSIGNABLE_STAFF_ROLES,
  STAFF_ROLE_PAGE_DEFAULTS,
} from '../../test/capabilities';

afterEach(() => vi.restoreAllMocks());

describe('invite roles (BR-037)', () => {
  it('are the session’s assignable_roles, in the backend’s order, with their labels', () => {
    const roles = assignableRoleOptions({ role: 'FARM_ADMIN', assignable_roles: ['FARMER', 'FARM_HAND', 'FARM_MANAGER'] });
    expect(roles.map((option) => option.value)).toEqual(['FARMER', 'FARM_HAND', 'FARM_MANAGER']);
    expect(roles[1].label).toBe('Farmhand');
  });

  it('are none when the backend sends none, whatever the role', () => {
    expect(assignableRoleOptions({ role: 'ADMIN', assignable_roles: [] })).toEqual([]);
    expect(assignableRoleOptions({ role: 'ADMIN' })).toEqual([]);
  });
});

describe('staff login roles (BR-044): the session’s assignable_staff_roles', () => {
  it('offers a FARM_ADMIN the four staff roles, in the HR forms’ order, never FARM_ADMIN', () => {
    const farmAdmin = { role: 'FARM_ADMIN', assignable_staff_roles: STAFF_ASSIGNABLE_STAFF_ROLES, role_page_defaults: STAFF_ROLE_PAGE_DEFAULTS };
    expect(staffLoginRoleOptions(farmAdmin).map((option) => option.value)).toEqual(['FARM_MANAGER', 'FARM_SUPERVISOR', 'FARM_HAND', 'VETERINARY_DOCTOR']);
    expect(initialStaffLoginRole(farmAdmin)).toBe('FARM_HAND');
  });

  it('offers a single-farm owner FARM_ADMIN too, and only what the backend lists', () => {
    const values = staffLoginRoleOptions({ role: 'FARMER', assignable_staff_roles: OWNER_ASSIGNABLE_STAFF_ROLES, role_page_defaults: OWNER_ROLE_PAGE_DEFAULTS }).map((option) => option.value);
    expect(values).toEqual(['FARM_ADMIN', 'FARM_MANAGER', 'FARM_SUPERVISOR', 'FARM_HAND', 'VETERINARY_DOCTOR']);
    expect(values).not.toContain('FARMER');
  });

  it('ignores role_page_defaults: its keys never add a role', () => {
    expect(staffLoginRoleOptions({ role: 'FARMER', assignable_staff_roles: ['FARM_HAND'], role_page_defaults: OWNER_ROLE_PAGE_DEFAULTS }).map((option) => option.value)).toEqual(['FARM_HAND']);
  });

  it('keeps a role the app has no option for yet, with a humanised label', () => {
    const options = staffLoginRoleOptions({ assignable_staff_roles: ['FARM_HAND', 'MILK_COLLECTOR'] });
    expect(options.map((option) => option.value)).toEqual(['FARM_HAND', 'MILK_COLLECTOR']);
    expect(options[1].label).toBe('Milk collector');
  });

  it('offers nothing when the backend sends [] or no list', () => {
    expect(staffLoginRoleOptions({ role: 'FARM_HAND', assignable_staff_roles: [] })).toEqual([]);
    expect(staffLoginRoleOptions({ role: 'FARM_HAND', role_page_defaults: STAFF_ROLE_PAGE_DEFAULTS })).toEqual([]);
    expect(initialStaffLoginRole({})).toBe('');
  });
});

describe('staff account normalization', () => {
  it('shows a staff member with no real name by role, and keeps the stored name for the form (BR-033)', () => {
    const staff = normalizeStaffRecord({ id: 4, name: null, full_name: '0712345678', role: 'FARM_HAND' });
    expect(staff.name).toBe('Farmhand');
    expect(staff.fullName).toBe('0712345678');
    expect(normalizeStaffRecord({ id: 5, name: 'Achieng', full_name: 'Achieng', role: 'FARM_HAND' }).name).toBe('Achieng');
  });

  it('preserves backend-owned account linkage fields', () => {
    expect(normalizeStaffRecord({
      id: 'staff_7',
      phone_number: '254712345678',
      user_id: 42,
      account_status: 'INVITED',
    })).toMatchObject({
      id: 'staff_7',
      phoneNumber: '254712345678',
      userId: 42,
      accountStatus: 'INVITED',
    });
  });

  it('normalizes invite status and preserves the forced-reset session flag', () => {
    expect(normalizeStaffRecord({ account_status: 'INVITE PENDING' }).accountStatus).toBe('INVITE_PENDING');
    expect(normalizeSessionUser({ id: 42, token: 'session-token', requires_password_reset: true }).requires_password_reset).toBe(true);
    expect(normalizeSessionUser({ id: 42, token: 'session-token', requiresPasswordReset: true }).requires_password_reset).toBe(true);
  });

  it('maps edited phone numbers to the backend staff update contract', async () => {
    const request = vi.spyOn(apiClient, 'patch').mockResolvedValue({
      data: { id: 7, phone_number: '254712345678' },
    });

    await hrApi.updateStaff(7, { name: 'Dominic Kamau', phoneNumber: '254712345678' });

    expect(request).toHaveBeenCalledWith('/hr/staff/7', {
      name: 'Dominic Kamau',
      phone_number: '254712345678',
    });
  });
});

describe('invite claim URL', () => {
  it('uses a backend-issued relative invite URL', () => {
    expect(resolveInviteClaimUrl(
      { invite_url: '/claim-account?token=server-token' },
      'https://farm.example'
    )).toBe('https://farm.example/claim-account?token=server-token');
  });

  it('falls back to a backend-issued token and rejects unsafe schemes', () => {
    expect(resolveInviteClaimUrl(
      { invite_token: 'server token' },
      'https://farm.example'
    )).toBe('https://farm.example/claim-account?token=server%20token');
    expect(resolveInviteClaimUrl(
      { invite_url: 'javascript:alert(1)' },
      'https://farm.example'
    )).toBe('');
  });

  it('does not manufacture a link without a server-issued credential', () => {
    expect(resolveInviteClaimUrl({}, 'https://farm.example')).toBe('');
  });
});
