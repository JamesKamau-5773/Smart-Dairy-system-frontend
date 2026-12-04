import { can, CAPABILITY } from './capabilities';
import { hasPageAccess } from './roles';

/**
 * Whether this account may manage cooperative members: the one rule the member onboarding route
 * and its sidebar link both ask. A cooperative workspace, and /me grants the members.invite
 * capability and the member_admin page (backend docs/contracts/capabilities.md). Never the role
 * (BR-037): the backend leaves members.invite out for a cooperative's member farmers.
 */
export function canInviteCooperativeMembers(user) {
  return user?.tenant_type === 'cooperative'
    && can(user, CAPABILITY.MEMBERS_INVITE)
    && hasPageAccess(user, 'member_admin');
}
