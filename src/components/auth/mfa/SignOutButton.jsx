import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { authCopy } from '../../../i18n/auth';

/** "Sign out" in the header of the two-factor and platform screens. */
export default function SignOutButton() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const signOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };
  return <button type="button" onClick={signOut} className="btn-secondary text-control">{authCopy.mfa.signOut}</button>;
}
