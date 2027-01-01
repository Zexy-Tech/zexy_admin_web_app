import { apiClient } from './client';

// Same single login endpoint as the fan + creator apps. Google only; admins can't sign up.
export interface TokenData {
  access_token: string; // the refresh token comes as an HttpOnly cookie
  token_type: string;
  role?: string;
}

interface Envelope<T> {
  success: boolean;
  data: T;
}

export const authApi = {
  google: async (idToken: string): Promise<TokenData> => {
    const res = await apiClient.post<Envelope<TokenData>>('/api/v1/auth/google', {
      id_token: idToken,
      app: 'admin',
      device_name: 'Admin Web',
      cookie: true,
    }, { withCredentials: true });
    return res.data.data;
  },
  /** Ends the session on the server and drops the cookie. */
  logout: () => apiClient.post('/api/v1/sessions/logout', null, { withCredentials: true }),
};

/** API errors arrive flat as "AUTH_004 - 403 - No admin account…": show only the text. */
export function apiErrorMessage(error: unknown, fallback: string): string {
  const data = (error as { response?: { data?: { message?: string; error?: { message?: string } } } })?.response?.data;
  const flat = data?.message;
  if (flat) return flat.split(' - ').slice(2).join(' - ') || flat;
  return data?.error?.message || fallback;
}
