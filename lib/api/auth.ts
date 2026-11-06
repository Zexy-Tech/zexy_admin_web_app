import { apiClient } from './client';

// Unified auth (same endpoints as the fan + creator apps). Admins: login only, no sign-up.
export interface TokenData {
  access_token: string;
  refresh_token: string;
  session_token: string;
  token_type: string;
  role?: string;
}

interface Envelope<T> {
  success: boolean;
  data: T;
}

export const authApi = {
  identify: async (username: string): Promise<{ exists: boolean; message: string }> => {
    const res = await apiClient.post<Envelope<{ exists: boolean; message: string }>>(
      '/api/v1/auth/identify',
      { username, app: 'admin' }
    );
    return res.data.data;
  },

  login: async (username: string, pin: string): Promise<TokenData> => {
    const res = await apiClient.post<Envelope<TokenData>>('/api/v1/auth/login', {
      username,
      pin,
      app: 'admin',
      device_name: 'Admin Web',
    });
    return res.data.data;
  },
};

/** API errors arrive flat as "AUTH_029 - 401 - Incorrect username or PIN": show only the text. */
export function apiErrorMessage(error: unknown, fallback: string): string {
  const data = (error as { response?: { data?: { message?: string; error?: { message?: string } } } })?.response?.data;
  const flat = data?.message;
  if (flat) return flat.split(' - ').slice(2).join(' - ') || flat;
  return data?.error?.message || fallback;
}
