import { can, CAPABILITY } from './capabilities';

/** Whether this account may manage cooperative members. */
export function canInviteCooperativeMembers(user) {
  return user?.tenant_type === 'cooperative'
    && can(user, CAPABILITY.MEMBERS_INVITE);
}
