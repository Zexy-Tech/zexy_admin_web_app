import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import axios, { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { apiClient } from '@/lib/api/client';
import { getAccessToken, setAccessToken } from '@/lib/session';
import { apiErrorMessage } from '@/lib/api/auth';
import { campaignsApi } from '@/lib/api/campaigns';
import { usersApi } from '@/lib/api/users';

let seen: InternalAxiosRequestConfig | undefined;
const reply = (data: unknown, status = 200): AxiosAdapter => async (config) => {
  seen = config;
  if (status >= 400) {
    throw Object.assign(new Error(`HTTP ${status}`), { config, response: { status, data, headers: {}, config, statusText: '' } });
  }
  return { data, status, statusText: 'OK', headers: {}, config };
};

beforeEach(() => { seen = undefined; localStorage.clear(); setAccessToken(null); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('apiErrorMessage', () => {
  it('reads the flat "CODE - status - message" format', () => {
    expect(apiErrorMessage({ response: { data: { message: 'USER_404 - 404 - User not found' } } }, 'x')).toBe('User not found');
  });
  it('reads the nested error format, else falls back', () => {
    expect(apiErrorMessage({ response: { data: { error: { message: 'Nope' } } } }, 'x')).toBe('Nope');
    expect(apiErrorMessage(new Error('network'), 'Failed to load')).toBe('Failed to load');
    expect(apiErrorMessage(undefined, 'Failed to load')).toBe('Failed to load');
  });
});

describe('apiClient', () => {
  it('sends the admin token', async () => {
    setAccessToken('adm');
    apiClient.defaults.adapter = reply({ success: true, data: {} });
    await apiClient.get('/api/v1/admin/fans');
    expect(seen?.headers.Authorization).toBe('Bearer adm');
  });

  it('a refused refresh clears the session and announces it once', async () => {
    vi.useFakeTimers();
    setAccessToken('adm');
    localStorage.setItem('auth_user', '{}');
    const onExpired = vi.fn();
    window.addEventListener('session-expired', onExpired);
    apiClient.defaults.adapter = reply({ success: false, message: 'AUTH_003 - 401 - Invalid token' }, 401);
    vi.spyOn(axios, 'post').mockRejectedValue(new AxiosError('x', undefined, undefined, undefined, {
      status: 401, data: { message: 'AUTH_003 - 401 - Token expired' }, statusText: '', headers: {}, config: {} as InternalAxiosRequestConfig,
    }));
    await Promise.allSettled([apiClient.get('/api/v1/admin/fans'), apiClient.get('/api/v1/admin/creators')]);
    expect(onExpired).toHaveBeenCalledOnce();
    expect((onExpired.mock.calls[0][0] as CustomEvent).detail).toEqual({ code: 'AUTH_003', message: 'Token expired' });
    expect(localStorage.getItem('auth_user')).toBeNull();
    expect(getAccessToken()).toBeNull();
    window.removeEventListener('session-expired', onExpired);
  });

  it('an expired token is renewed once and the requests are retried', async () => {
    setAccessToken('old');
    localStorage.setItem('auth_user', '{}');
    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: { data: { access_token: 'new' } } });
    apiClient.defaults.adapter = (config) =>
      reply({ success: true }, config.headers.Authorization === 'Bearer new' ? 200 : 401)(config);
    const all = await Promise.all([apiClient.get('/a'), apiClient.get('/b')]);
    expect(all.map((r) => r.status)).toEqual([200, 200]);
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('a failed login (auth endpoint) does not log the admin out', async () => {
    setAccessToken('adm');
    const onExpired = vi.fn();
    window.addEventListener('session-expired', onExpired);
    apiClient.defaults.adapter = reply({ message: 'AUTH_003 - 401 - Invalid Google token' }, 401);
    await expect(apiClient.post('/api/v1/auth/google', {})).rejects.toThrow();
    expect(onExpired).not.toHaveBeenCalled();
    expect(getAccessToken()).toBe('adm');
    window.removeEventListener('session-expired', onExpired);
  });
});

describe('campaignsApi.list', () => {
  it('maps notification rows, including legacy field names', async () => {
    apiClient.defaults.adapter = reply({
      success: true,
      data: {
        total: 2, limit: 10, offset: 10,
        notifications: [
          { notification_id: 7, title: 'Hi', body: 'There', targeted_ids: [1, 2, 3], sent_date_time: '2026-11-01T10:00:00' },
          { notificationId: '', title: null, first_sent_at: '2026-10-01T10:00:00' },
        ],
      },
    });
    const res = await campaignsApi.list({ limit: 10, offset: 10 });
    expect(seen?.url).toBe('/api/v1/admin/notifications?limit=10&offset=10');
    expect(res).toMatchObject({ total: 2, pageSize: 10, page: 2 });
    expect(res.campaigns[0]).toMatchObject({ id: '7', name: 'Notification #7', recipientsCount: 3, sent_date_time: '2026-11-01T10:00:00' });
    // blank id: stable fallback key, empty texts, zero recipients
    expect(res.campaigns[1]).toMatchObject({ id: '2026-10-01T10:00:00-1', campaign_id: undefined, title: '', body: '', recipientsCount: 0 });
  });
});

describe('usersApi.listFans', () => {
  it('normalizes last_login_on / sex from the API into the UI fields', async () => {
    apiClient.defaults.adapter = reply({
      success: true,
      data: { total: 1, limit: 20, offset: 0, users: [{ id: 3, username: 'a', last_login_on: '2026-11-01', sex: 'female' }] },
    });
    const res = await usersApi.listFans({ limit: 20 });
    expect(seen?.params).toEqual({ limit: 20 });
    expect(res.users[0]).toMatchObject({ id: 3, last_login_at: '2026-11-01', gender: 'female' });
  });
  it('an empty page stays empty (no placeholder users)', async () => {
    apiClient.defaults.adapter = reply({ success: true, data: { total: 0, limit: 20, offset: 0 } });
    expect((await usersApi.listFans()).users).toEqual([]);
  });
});
