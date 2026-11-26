import React, { createContext, useState, useEffect, useContext } from 'react';
import { useAuth } from './AuthContext';
import { tenantRef } from '../lib/tenantRef';
import { queryClient } from '../providers/QueryProvider';
import { authApi, getApiErrorMessage } from '../lib/backendApi';
import { offlineFailureMessage } from '../lib/offlinePolicy';
import { reportError } from '../lib/telemetry';

export const TenantContext = createContext();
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

export function TenantProvider({ children }) {
  const { currentUser, updateSession, refreshUser } = useAuth();
  const [activeFarm, setActiveFarm] = useState(() => readStoredActiveFarm());
  const [isSwitching, setIsSwitching] = useState(false);
  const [switchError, setSwitchError] = useState('');

  useEffect(() => {
    const scopedTenantId = currentUser?.tenant_id;
    if (currentUser && scopedTenantId) {
      const availableFarms = Array.isArray(currentUser.available_farms) ? currentUser.available_farms : [];
      const storedActiveFarm = readStoredActiveFarm();
      const currentFarmId = currentUser.farm_id ?? storedActiveFarm?.id ?? availableFarms[0]?.id ?? null;
      const currentFarmName = currentUser.farm_name
        ?? storedActiveFarm?.name
        ?? availableFarms.find((farm) => farm.id === currentFarmId)?.name
        ?? availableFarms[0]?.name
        ?? null;

      // 1. Sync the non-React Axios interceptor ref
      tenantRef.tenantId = scopedTenantId;
      tenantRef.farmId = currentFarmId;
      
      // 2. Set the React UI state
      const resolvedActiveFarm = currentFarmId
        ? { id: currentFarmId, name: currentFarmName }
        : null;

      setActiveFarm(resolvedActiveFarm);
      writeStoredActiveFarm(resolvedActiveFarm);
    } else {
      tenantRef.tenantId = null;
      tenantRef.farmId = null;
      sessionStorage.removeItem(ACTIVE_FARM_STORAGE_KEY);
      setActiveFarm(null);
    }
  }, [currentUser]);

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

      // Update global auth state which triggers the useEffect above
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