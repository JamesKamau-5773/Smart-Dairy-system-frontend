import { createContext } from 'react';

// The tenant context object, on its own so TenantContext.jsx exports only its provider
// (useTenant reads it).
export const TenantContext = createContext();
