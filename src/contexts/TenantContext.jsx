import { useEffect, useMemo, useState } from 'react';
import { TenantContext } from './tenantContextObject';
import { useAuth } from './AuthContext';
import { tenantRef } from '../lib/tenantRef';
import { queryClient } from '../providers/QueryProvider';
import { authApi, getApiErrorMessage } from '../lib/backendApi';
import { offlineFailureMessage } from '../lib/offlinePolicy';
import { reportError } from '../lib/telemetry';

const ACTIVE_FARM_STORAGE_KEY = 'jivu_active_farm';

function readStoredActiveFarm() {
  try {
    const raw = sessionStorage.getItem(ACTIVE_FARM_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;

    return {
      id: parsed.id ?? null,
      name: parsed.name ?? null,
    };
  } catch {
    return null;
  }
}

function writeStoredActiveFarm(farm) {
  if (!farm?.id) {
    sessionStorage.removeItem(ACTIVE_FARM_STORAGE_KEY);
    return;
  }

  sessionStorage.setItem(ACTIVE_FARM_STORAGE_KEY, JSON.stringify({
    id: farm.id,
    name: farm.name ?? null,
  }));
}

/** The active farm for a signed-in account with a workspace, or null. */
function resolveActiveFarm(currentUser) {
  if (!currentUser?.tenant_id) return null;
  const availableFarms = Array.isArray(currentUser.available_farms) ? currentUser.available_farms : [];
  const storedActiveFarm = readStoredActiveFarm();
  const id = currentUser.farm_id ?? storedActiveFarm?.id ?? availableFarms[0]?.id ?? null;
  if (!id) return null;
  const name = currentUser.farm_name
    ?? storedActiveFarm?.name
    ?? availableFarms.find((farm) => farm.id === id)?.name
    ?? availableFarms[0]?.name
    ?? null;
  return { id, name };
}

export function TenantProvider({ children }) {
  const { currentUser, updateSession, refreshUser } = useAuth();
  const [isSwitching, setIsSwitching] = useState(false);
  const [switchError, setSwitchError] = useState('');

  // The farm the session works in, from the account (then this tab's last choice, then its first
  // farm). Worked out while rendering, so it's never a render behind the account.
  const activeFarm = useMemo(() => resolveActiveFarm(currentUser), [currentUser]);

  // Outside React: the request headers (tenantRef) and this tab's stored choice follow it.
  useEffect(() => {
    if (currentUser?.tenant_id) {
      tenantRef.tenantId = currentUser.tenant_id;
      tenantRef.farmId = activeFarm?.id ?? null;
      writeStoredActiveFarm(activeFarm);
    } else {
      tenantRef.tenantId = null;
      tenantRef.farmId = null;
      sessionStorage.removeItem(ACTIVE_FARM_STORAGE_KEY);
    }
  }, [currentUser, activeFarm]);

  const switchFarm = async (newFarmId) => {
    if (!currentUser || currentUser.farm_id === newFarmId) return;
    
    setIsSwitching(true);
    setSwitchError('');
    try {
      const response = await authApi.switchFarm(newFarmId);
      
      const updatedUser = {
        ...currentUser,
        ...response,
        farm_id: response.farm_id,
        farm_name: response.farm_name,
        token: response.token 
      };

      // Wipe the TanStack cache to guarantee zero data bleed between farms
      queryClient.clear();

      // The new session makes the active farm follow (resolveActiveFarm).
      await updateSession(updatedUser);
      writeStoredActiveFarm({ id: updatedUser.farm_id, name: updatedUser.farm_name });
      // The switch answer has no `capabilities`: read them for this farm from /me.
      refreshUser().catch(() => {});

    } catch (error) {
      // The farm didn't change; say so where the farmer chose it.
      reportError(error, { where: 'TenantContext.switchFarm' });
      setSwitchError(offlineFailureMessage(error, 'You’re still on the same farm.')
        ?? getApiErrorMessage(error, 'Couldn’t switch farms. You’re still on the same farm. Try again.'));
    } finally {
      setIsSwitching(false);
    }
  };

  return (
    <TenantContext.Provider value={{
      tenantId: currentUser?.tenant_id,
      farmId: activeFarm?.id ?? currentUser?.farm_id ?? null,
      farmName: activeFarm?.name ?? currentUser?.farm_name ?? null,
      // Only a cooperative has these (backend B8); scoping always uses tenantId.
      cooperativeId: currentUser?.cooperative_id ?? null,
      cooperativeName: currentUser?.cooperative_name ?? null,
      tenantType: currentUser?.tenant_type,
      activeFarm,
      availableFarms: currentUser?.available_farms || [],
      // The backend's tenant_type alone decides; a single-farm workspace has no farm switcher.
      isCooperative: currentUser?.tenant_type === 'cooperative',
      switchFarm,
      isSwitching,
      switchError,
    }}>
      {children}
    </TenantContext.Provider>
  );
}