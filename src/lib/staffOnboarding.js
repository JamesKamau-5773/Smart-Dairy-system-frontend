import { staffCopy } from '../i18n/staff';
import { humanizeEnum } from './enumLabel';

// Labels and descriptions are read from staffCopy when shown, so they follow the chosen language.
// A role with no string yet reads as its humanised code.
const roleOption = (value) => Object.freeze({
  value,
  get label() { return staffCopy.roles[value]?.label ?? humanizeEnum(value); },
  get description() { return staffCopy.roles[value]?.description ?? ''; },
});

// The roles a staff record can have (the HR forms).
export const FARM_STAFF_ROLE_OPTIONS = Object.freeze(
  ['FARM_ADMIN', 'FARM_MANAGER', 'FARM_SUPERVISOR', 'FARM_HAND', 'VETERINARY_DOCTOR'].map(roleOption),
);

export const STAFF_PAGE_ACCESS_OPTIONS = Object.freeze([
  'dashboard', 'production', 'tasks', 'herd', 'breeding', 'medical', 'feeding', 'feed',
  'customers', 'finance', 'inventory', 'reports', 'safety', 'staff', 'payroll', 'member_admin',
].map((key) => Object.freeze({ key, get label() { return staffCopy.pages[key]; } })));

const allPageKeys = STAFF_PAGE_ACCESS_OPTIONS.map(({ key }) => key);
// TODO(BR-041): a copy of the backend's default pages per role, used to pre-fill the page access
// of a new login. It goes once the backend sends role defaults.
export const DEFAULT_STAFF_PAGE_ACCESS = Object.freeze({
  // Farm hands feed the cows but don't see prices or recipe shares.
  FARM_HAND: ['production', 'tasks', 'herd', 'feeding'],
  VETERINARY_DOCTOR: ['herd', 'breeding', 'medical'],
  FARM_SUPERVISOR: ['production', 'tasks', 'herd', 'breeding', 'medical', 'feed', 'reports', 'safety'],
  FARM_MANAGER: ['dashboard', 'production', 'tasks', 'herd', 'breeding', 'medical', 'feed', 'customers', 'reports', 'safety'],
  FARM_ADMIN: allPageKeys,
});

export function getDefaultStaffPageAccess(role) {
  const token = String(role || '').trim().replace(/[-\s]+/g, '_').toUpperCase();
  const normalized = token === 'SUPERVISOR' ? 'FARM_SUPERVISOR'
    : ['VET', 'VET_ASSISTANT'].includes(token) ? 'VETERINARY_DOCTOR'
      : token === 'FARMHAND' ? 'FARM_HAND' : token;
  return [...(DEFAULT_STAFF_PAGE_ACCESS[normalized] ?? [])];
}

/**
 * The roles this user may give a member they invite, one at a time or by CSV: the session's
 * `assignable_roles`, as the backend sends them (`[]` when the user may not invite, BR-037).
 */
export function assignableRoleOptions(user) {
  return (Array.isArray(user?.assignable_roles) ? user.assignable_roles : []).map(roleOption);
}

export function resolveInviteClaimUrl(invite, origin = '') {
  const rawUrl = invite?.invite_url ?? invite?.inviteUrl ?? invite?.invite_path ?? invite?.invitePath;
  const token = invite?.invite_token ?? invite?.inviteToken;
  const candidate = rawUrl || (token ? `/claim-account?token=${encodeURIComponent(token)}` : '');

  if (!candidate) return '';

  try {
    const resolved = new URL(candidate, origin || 'http://localhost');
    if (!['http:', 'https:'].includes(resolved.protocol)) return '';
    return origin ? resolved.toString() : candidate;
  } catch {
    return '';
  }
}
