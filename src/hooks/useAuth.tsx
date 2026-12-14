import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { User, AuthContextType } from '../types/auth';
import { fetchCurrentUser, logoutUser } from '../services/auth';
import { clearCsrfTokenCache, getCsrfToken } from '../services/api';
import { isMockModeActive, isProdCompileTime } from '../config/env';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

let mockAuthBundlePromise:
  | Promise<[typeof import('../mock/mockManager'), typeof import('../mock/mockProfiles')]>
  | null = null;

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [status, setStatus] = useState<AuthContextType['status']>('loading');

  const refreshUser = useCallback(async () => {
    try {
      if ((typeof __G4X_IS_PROD__ === 'undefined' || !__G4X_IS_PROD__) && isMockModeActive()) {
        mockAuthBundlePromise ??= Promise.all([
          import('../mock/mockManager'),
          import('../mock/mockProfiles'),
        ]);
        const [{ getActiveMockRole, getActiveMockScenario }, { getMockUser }] =
          await mockAuthBundlePromise;
        clearCsrfTokenCache();
        if (getActiveMockScenario() === 'unauthenticated') {
          setUser(null);
          setCsrfToken(null);
          setStatus('unauthenticated');
          return;
        }
        const mockRole = getActiveMockRole();
        const mockUser = getMockUser(mockRole);
        if (!mockUser) {
          setUser(null);
          setCsrfToken(null);
          setStatus('unauthenticated');
          return;
        }
        setUser({ ...mockUser });
        setCsrfToken('mock-csrf-token-g4x-lab');
        setStatus('authenticated');
        return;
      }

      const [currentUser, token] = await Promise.all([
        fetchCurrentUser(),
        getCsrfToken(),
      ]);
      setUser(currentUser);
      setCsrfToken(token);
      setStatus(currentUser ? 'authenticated' : 'unauthenticated');
    } catch {
      setUser(null);
      setCsrfToken(null);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // Subscribe to DevToolbar / DevLogin mock session & scenario events ONLY when dev mock mode is active
  useEffect(() => {
    if (isProdCompileTime() || !isMockModeActive()) return;
    const handleRefresh = () => {
      clearCsrfTokenCache();
      refreshUser();
    };
    window.addEventListener('g4x_mock_role_changed', handleRefresh);
    window.addEventListener('g4x_mock_status_changed', handleRefresh);
    window.addEventListener('g4x_mock_scenario_changed', handleRefresh);
    window.addEventListener('g4x_mock_data_reset', handleRefresh);
    return () => {
      window.removeEventListener('g4x_mock_role_changed', handleRefresh);
      window.removeEventListener('g4x_mock_status_changed', handleRefresh);
      window.removeEventListener('g4x_mock_scenario_changed', handleRefresh);
      window.removeEventListener('g4x_mock_data_reset', handleRefresh);
    };
  }, [refreshUser]);

  // Authoritative RBAC role & permission checks (never bypassed in mock or integrated mode)
  const hasRole = useCallback((...roles: string[]): boolean => {
    if (!user || !user.roles) return false;
    const normalizedRoles = user.roles.map((r) => String(r).toLowerCase());
    return roles.some((role) => normalizedRoles.includes(role.toLowerCase()));
  }, [user]);

  const hasPermission = useCallback((...perms: string[]): boolean => {
    if (!user || !user.permissions) return false;
    if (user.permissions.includes('*')) return true;
    return perms.some((p) => user.permissions?.includes(p));
  }, [user]);

  const handleLogout = useCallback(async () => {
    clearCsrfTokenCache();
    if ((typeof __G4X_IS_PROD__ === 'undefined' || !__G4X_IS_PROD__) && isMockModeActive()) {
      mockAuthBundlePromise ??= Promise.all([
        import('../mock/mockManager'),
        import('../mock/mockProfiles'),
      ]);
      const [{ setActiveMockRole }] = await mockAuthBundlePromise;
      setActiveMockRole('guest');
      setUser(null);
      setCsrfToken(null);
      setStatus('unauthenticated');
      return;
    }
    await logoutUser();
  }, []);

  const mockActive = !isProdCompileTime() && isMockModeActive();

  const value: AuthContextType = {
    user,
    status,
    csrfToken,
    loginUrl: mockActive ? '/dev/login' : '/auth/discord',
    logout: handleLogout,
    refreshUser,
    hasRole,
    hasPermission,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
