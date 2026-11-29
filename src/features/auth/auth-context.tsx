import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getAccessToken, setAccessToken, getStoredRefreshToken, setStoredRefreshToken, clearAuthSession } from '@/lib/api';
import { queryClient } from '@/lib/query-client';
import { ApplicationRole, AuthUser, LoginRequest, LoginResponse, RefreshResponse } from '@/types/api';
import { parseAPIError } from '@/lib/error-parser';

interface AuthContextType {
  user: AuthUser | null;
  role: ApplicationRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchCurrentUser = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const response = await api.get<AuthUser>('/api/v1/auth/me/');
      setUser(response.data);
      return response.data;
    } catch {
      return null;
    }
  }, []);

  // Initialize session on mount (browser reload restoration)
  useEffect(() => {
    let mounted = true;

    async function initSession() {
      const storedRefresh = getStoredRefreshToken();

      if (!storedRefresh) {
        if (mounted) setIsLoading(false);
        return;
      }

      try {
        // Attempt initial token refresh
        const refreshResp = await api.post<RefreshResponse>('/api/v1/auth/refresh/', {
          refresh: storedRefresh,
        });

        if (refreshResp.data.access) {
          setAccessToken(refreshResp.data.access);
          if (refreshResp.data.refresh) {
            setStoredRefreshToken(refreshResp.data.refresh);
          }
          await fetchCurrentUser();
        }
      } catch (err: any) {
        // Only invalidate stored session if the backend explicitly rejected the token (HTTP 401).
        // Transient network errors, cold-start timeouts, or 502/503/504 gateway errors preserve the session.
        const isAuthRejection = err?.response?.status === 401;
        if (isAuthRejection) {
          clearAuthSession();
          if (mounted) setUser(null);
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    initSession();

    // Listen for auth cleared events (e.g. invalid token version or 401 refresh failure)
    const handleAuthCleared = () => {
      setUser(null);
      queryClient.clear();
    };
    window.addEventListener('vectra:auth:cleared', handleAuthCleared);

    return () => {
      mounted = false;
      window.removeEventListener('vectra:auth:cleared', handleAuthCleared);
    };
  }, [fetchCurrentUser]);

  // Periodic role / status re-verification (every 60 seconds while authenticated)
  useEffect(() => {
    if (!user) return;

    const interval = setInterval(() => {
      fetchCurrentUser();
    }, 60000);

    return () => clearInterval(interval);
  }, [user, fetchCurrentUser]);

  const login = async (credentials: LoginRequest) => {
    try {
      const response = await api.post<LoginResponse>('/api/v1/auth/login/', credentials);
      const { access, refresh, user: userData } = response.data;

      setAccessToken(access);
      setStoredRefreshToken(refresh);
      setUser(userData);

      // Reset cache for fresh user session
      queryClient.clear();
    } catch (error) {
      throw parseAPIError(error);
    }
  };

  const logout = async () => {
    const refreshToken = getStoredRefreshToken();
    try {
      if (refreshToken && getAccessToken()) {
        await api.post('/api/v1/auth/logout/', { refresh: refreshToken });
      }
    } catch {
      // Best-effort logout: even if network fails, client session is cleared
    } finally {
      clearAuthSession();
      setUser(null);
      queryClient.clear();
    }
  };

  const refreshProfile = async () => {
    await fetchCurrentUser();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role ?? null,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
