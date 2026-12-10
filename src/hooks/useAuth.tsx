import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { User, AuthContextType } from '../types/auth';
import { fetchCurrentUser, logoutUser } from '../services/auth';
import { clearCsrfTokenCache, getCsrfToken } from '../services/api';
import {
  isMockModeActive,
  getActiveMockRole,
  EVENT_MOCK_ROLE_CHANGED,
  EVENT_MOCK_STATUS_CHANGED,
  EVENT_MOCK_SCENARIO_CHANGED,
  EVENT_MOCK_DATA_RESET,
  setActiveMockRole,
} from '../mock/mockManager';
import { getMockUser } from '../mock/mockProfiles';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [status, setStatus] = useState<AuthContextType['status']>('loading');

  const refreshUser = useCallback(async () => {
    try {
      if (isMockModeActive()) {
        const mockRole = getActiveMockRole();
        const mockUser = getMockUser(mockRole);
        clearCsrfTokenCache();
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

  // Subscribe to DevToolbar mock session / scenario events ONLY when mock mode is active
  useEffect(() => {
    if (!isMockModeActive()) return;
    const handleRefresh = () => {
      clearCsrfTokenCache();
      refreshUser();
    };
    window.addEventListener(EVENT_MOCK_ROLE_CHANGED, handleRefresh);
    window.addEventListener(EVENT_MOCK_STATUS_CHANGED, handleRefresh);
    window.addEventListener(EVENT_MOCK_SCENARIO_CHANGED, handleRefresh);
    window.addEventListener(EVENT_MOCK_DATA_RESET, handleRefresh);
    return () => {
      window.removeEventListener(EVENT_MOCK_ROLE_CHANGED, handleRefresh);
      window.removeEventListener(EVENT_MOCK_STATUS_CHANGED, handleRefresh);
      window.removeEventListener(EVENT_MOCK_SCENARIO_CHANGED, handleRefresh);
      window.removeEventListener(EVENT_MOCK_DATA_RESET, handleRefresh);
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
    if (isMockModeActive()) {
      setActiveMockRole('guest');
      setUser(null);
      setCsrfToken(null);
      setStatus('unauthenticated');
      return;
    }
    await logoutUser();
  }, []);

  const value: AuthContextType = {
    user,
    status,
    csrfToken,
    loginUrl: '/auth/discord',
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
