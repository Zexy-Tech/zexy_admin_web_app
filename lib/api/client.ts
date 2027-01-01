import axios, { type AxiosError } from 'axios';
import { config } from '@/lib/config';
import { clearSession, getAccessToken, hasLogin, isRefused, refreshAccessToken } from '@/lib/session';

// Authentication error codes that should trigger logout
const AUTH_ERROR_CODES = ['AUTH_002', 'AUTH_003', 'AUTH_004', 'AUTH_005', 'AUTH_008'];

// Create axios instance with runtime-configurable base URL
export const apiClient = axios.create({
  baseURL: config.apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Login and refresh answer for themselves: a 401 there must not start another refresh or the redirect below.
const isAuthCall = (url?: string) => !!url?.includes('/api/v1/auth/');

apiClient.interceptors.request.use(async (config) => {
  if (typeof window !== 'undefined' && !isAuthCall(config.url)) {
    // After a page load the token is gone from memory: get a new one before the first request
    const token = getAccessToken() ?? (hasLogin() ? await refreshAccessToken().catch(onRefreshError) : null);
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function onRefreshError(error: unknown): never {
  if (isRefused(error)) endSession((error as AxiosError<{ message?: string }>).response?.data?.message);
  throw error;
}

/** `flat` is the API's "CODE - STATUS - text". SessionExpiryModal shows the text before the redirect. */
function endSession(flat = '') {
  if (!hasLogin()) return; // parallel requests fail together: announce it once
  const [code, , ...text] = flat.split(' - ');
  clearSession();
  window.dispatchEvent(new CustomEvent('session-expired', {
    detail: { code, message: text.join(' - ') || 'Your session has expired' },
  }));
  setTimeout(() => {
    window.location.href = '/login';
  }, 2000);
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    if (typeof window === 'undefined' || isAuthCall(request?.url)) return Promise.reject(error);

    const status = error.response?.status;
    const message = String(error.response?.data?.message ?? '');
    if (status === 401 && !request._retry && hasLogin()) {
      request._retry = true;
      await refreshAccessToken().catch(onRefreshError);
      return apiClient(request); // the request interceptor adds the new token
    }
    if (status === 401 || (status === 403 && AUTH_ERROR_CODES.includes(message.split(' - ')[0]))) endSession(message);
    return Promise.reject(error);
  }
);
