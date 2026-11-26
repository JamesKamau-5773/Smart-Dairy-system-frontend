import { useAuth } from '../contexts/AuthContext';
import { can } from '../lib/capabilities';

/** `can(action)` for the signed-in user (lib/capabilities.js). */
export function useCan() {
  const { currentUser } = useAuth();
  return (action) => can(currentUser, action);
}
