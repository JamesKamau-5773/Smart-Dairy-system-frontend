import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TenantProvider } from '../TenantContext';
import { useTenant } from '../../hooks/useTenant';
import { useAuth } from '../AuthContext';
import { authApi, normalizeSessionUser } from '../../lib/backendApi';

void React;

vi.mock('../AuthContext', () => ({ useAuth: vi.fn() }));
afterEach(cleanup);

// What the backend sends since B8: cooperative_id only for a cooperative.
const twoFarms = [{ id: 'farm_1', name: 'Upper' }, { id: 'farm_2', name: 'Lower' }];
const singleFarm = normalizeSessionUser({ id: 1, role: 'FARMER', token: 't', tenant_id: 'tenant_1', tenant_type: 'single', cooperative_id: null, farm_id: 'farm_1', available_farms: twoFarms });
const cooperative = normalizeSessionUser({ id: 2, role: 'ADMIN', token: 't', tenant_id: 'tenant_2', tenant_type: 'cooperative', cooperative_id: 'tenant_2', cooperative_name: 'Kiambu Dairy', farm_id: 'farm_3', available_farms: twoFarms });

function Probe() {
  const { tenantId, cooperativeId, isCooperative } = useTenant();
  return <p>{`${tenantId} | ${cooperativeId ?? 'none'} | ${isCooperative ? 'cooperative' : 'single'}`}</p>;
}

const renderFor = (currentUser) => {
  useAuth.mockReturnValue({ currentUser, adoptSession: vi.fn() });
  render(<TenantProvider><Probe /></TenantProvider>);
};

describe('tenant type from the backend', () => {
  it('never fills cooperative_id in from tenant_id', () => {
    expect(singleFarm.cooperative_id).toBeNull();
    expect(singleFarm.tenant_id).toBe('tenant_1');
    expect(cooperative.cooperative_id).toBe('tenant_2');
  });

  it('treats a single-farm workspace as single, even with several farms (no farm switcher)', () => {
    renderFor(singleFarm);
    expect(screen.getByText('tenant_1 | none | single')).toBeTruthy();
  });

  it('treats a cooperative as one by tenant_type', () => {
    renderFor(cooperative);
    expect(screen.getByText('tenant_2 | tenant_2 | cooperative')).toBeTruthy();
  });
});

describe('switching farms (BR-038)', () => {
  function SwitchProbe() {
    const { switchFarm } = useTenant();
    return <button type="button" onClick={() => switchFarm('farm_2')}>switch</button>;
  }

  it('adopts the switch answer as the whole session, with nothing merged from the old one', async () => {
    const answer = normalizeSessionUser({ id: 2, role: 'ADMIN', token: 'farm-2-token', tenant_id: 'tenant_2', tenant_type: 'cooperative', farm_id: 'farm_2', farm_name: 'Lower', capabilities: ['milk.record'] });
    const spy = vi.spyOn(authApi, 'switchFarm').mockResolvedValue(answer);
    const adoptSession = vi.fn(async (session) => session);
    useAuth.mockReturnValue({ currentUser: cooperative, adoptSession });
    render(<TenantProvider><SwitchProbe /></TenantProvider>);

    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'switch' })); });

    expect(adoptSession).toHaveBeenCalledWith(answer);
    spy.mockRestore();
  });
});
