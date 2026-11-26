import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { PLATFORM_REFUSED_EVENT } from '../../lib/sessionEvents';
import { PLATFORM_ROUTES, PLATFORM_STEPS, platformRoute } from '../../lib/platformSession';

/**
 * Turns the backend's platform refusals into navigation instead of errors. Mounted once inside
 * the router; renders nothing.
 * - 403 PLATFORM_SCOPE: the platform admin reached a farm route; go to the platform page.
 * - 403 MFA_REQUIRED: this session hasn't passed two-factor on the server (e.g. it was reset
 *   there); read /me again and go to the step it names.
 */
export default function PlatformRefusalRedirect() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const refreshRef = useRef(refreshUser);
  useEffect(() => {
    refreshRef.current = refreshUser;
  }, [refreshUser]);

  useEffect(() => {
    const onRefused = async (event) => {
      if (event.detail?.code === 'PLATFORM_SCOPE') {
        navigate(PLATFORM_ROUTES[PLATFORM_STEPS.READY], { replace: true });
        return;
      }
      try {
        const user = await refreshRef.current();
        navigate(platformRoute(user) ?? PLATFORM_ROUTES[PLATFORM_STEPS.VERIFY], { replace: true });
      } catch {
        navigate(PLATFORM_ROUTES[PLATFORM_STEPS.VERIFY], { replace: true });
      }
    };
    window.addEventListener(PLATFORM_REFUSED_EVENT, onRefused);
    return () => window.removeEventListener(PLATFORM_REFUSED_EVENT, onRefused);
  }, [navigate]);

  return null;
}
