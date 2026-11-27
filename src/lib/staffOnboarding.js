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

/**
 * The pages a login can be given: the session's `page_keys`, in the backend's order (BR-041), each
 * labelled from staffCopy.pages (a key with no string yet reads as its humanised key).
 */
export function pageAccessOptions(user) {
  return (Array.isArray(user?.page_keys) ? user.page_keys : [])
    .map((key) => Object.freeze({ key, get label() { return staffCopy.pages[key] ?? humanizeEnum(key); } }));
}

/** The pages a new login of `role` gets: the session's `role_page_defaults[role]`; none when not sent. */
export function defaultPageAccess(user, role) {
  const defaults = user?.role_page_defaults?.[role];
  return Array.isArray(defaults) ? [...defaults] : [];
}

/**
 * The roles this user may give a staff login (Add employee, Invite to app): the staff roles the
 * backend lists in the session's `role_page_defaults` (BR-043), never one it would refuse. None
 * when it sends no defaults.
 */
export function staffLoginRoleOptions(user) {
  const assignable = user?.role_page_defaults ?? {};
  return FARM_STAFF_ROLE_OPTIONS.filter((option) => Object.hasOwn(assignable, option.value));
}

/** The role a staff login form starts from: a farm hand when it may be given, else the first offered. */
export function initialStaffLoginRole(user) {
  const options = staffLoginRoleOptions(user);
  return options.some((option) => option.value === 'FARM_HAND') ? 'FARM_HAND' : (options[0]?.value ?? '');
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
