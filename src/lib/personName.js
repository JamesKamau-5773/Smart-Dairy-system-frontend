import { commonCopy } from '../i18n/common';
import { roleName } from './roleName';

// How a person is shown to others. The backend sends a name only when the person has a real one
// (never a phone number or a role label, BR-033), so a missing name is worded here, in the
// user's language: the person's role when known, else "Team member".

const text = (value) => (typeof value === 'string' ? value.trim() : '');

/** `name` as the backend sent it; else the role in words; else "Team member". */
export function personName(name, role) {
  return text(name) || (role ? roleName(role) : '') || commonCopy.person.teamMember;
}

/** Who milked: the backend's `milker_name`; null means no milker was recorded ("Not recorded"). */
export function milkerName(name) {
  return text(name) || commonCopy.person.notRecorded;
}
