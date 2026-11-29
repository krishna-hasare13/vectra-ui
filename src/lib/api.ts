import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { RefreshResponse } from '@/types/api';

/**
 * Base URL resolution:
 * 1. Read import.meta.env.VITE_API_BASE_URL (which vite.config.ts normalizes from VITE_*, REACT_APP_*, or API_BASE_URL)
 * 2. Fallback to http://127.0.0.1:8000
 */
const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  // 45s timeout accommodates Render / Neon free tier cold-start awakenings
  timeout: 45000,
});

/**
 * In-memory token storage for short-lived access token.
 * Refresh token is stored in sessionStorage for browser reload recovery.
 */
let inMemoryAccessToken: string | null = null;
let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setAccessToken(token: string | null) {
  inMemoryAccessToken = token;
}

export function getStoredRefreshToken(): string | null {
  try {
    return sessionStorage.getItem('vectra_refresh_token');
  } catch {
    return null;
  }
}

export function setStoredRefreshToken(token: string | null) {
  try {
    if (token) {
      sessionStorage.setItem('vectra_refresh_token', token);
    } else {
      sessionStorage.removeItem('vectra_refresh_token');
    }
  } catch {
    // sessionStorage unavailable or restricted
  }
}

export function clearAuthSession() {
  inMemoryAccessToken = null;
  setStoredRefreshToken(null);
  window.dispatchEvent(new CustomEvent('vectra:auth:cleared'));
}

function subscribeTokenRefresh(cb: (token: string) => void) {
  refreshSubscribers.push(cb);
}

function onRefreshed(token: string) {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
}

function onRefreshFailed() {
  refreshSubscribers = [];
}

// Request Interceptor: Attach Access Token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (inMemoryAccessToken && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Single-Flight Refresh Mutex
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // If no response or not 401, reject immediately
    if (!error.response || error.response.status !== 401 || !originalRequest) {
      return Promise.reject(error);
    }

    const url = originalRequest.url || '';

    // Do not attempt refresh on auth endpoints (login, refresh, logout)
    if (
      url.includes('/api/v1/auth/login/') ||
      url.includes('/api/v1/auth/refresh/') ||
      url.includes('/api/v1/auth/logout/')
    ) {
      return Promise.reject(error);
    }

    // Do not retry more than once
    if (originalRequest._retry) {
      clearAuthSession();
      return Promise.reject(error);
    }

    const currentRefreshToken = getStoredRefreshToken();
    if (!currentRefreshToken) {
      clearAuthSession();
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    if (isRefreshing) {
      // Queue concurrent 401 requests until single-flight refresh completes
      return new Promise((resolve) => {
        subscribeTokenRefresh((newToken: string) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          resolve(api(originalRequest));
        });
      });
    }

    isRefreshing = true;

    try {
      const response = await axios.post<RefreshResponse>(
        `${API_BASE_URL}/api/v1/auth/refresh/`,
        { refresh: currentRefreshToken },
        { headers: { 'Content-Type': 'application/json' } }
      );

      const newAccessToken = response.data.access;
      setAccessToken(newAccessToken);

      // If rotation returned a new refresh token, update storage
      if (response.data.refresh) {
        setStoredRefreshToken(response.data.refresh);
      }

      onRefreshed(newAccessToken);

      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
      return api(originalRequest);
    } catch (refreshErr) {
      onRefreshFailed();
      clearAuthSession();
      return Promise.reject(refreshErr);
    } finally {
      isRefreshing = false;
    }
  }
);
