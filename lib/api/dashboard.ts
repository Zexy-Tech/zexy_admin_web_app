import { apiClient } from './client';

export interface DashboardStats {
  total_creators: number;
  active_fans: number;
  creator_earnings_this_month: number;
  pending_payouts_count: number;
  creator_growth_pct: number;
  fan_growth_pct: number;
  earnings_growth_pct: number;
}

export interface ActivityEvent {
  id: number;
  description: string;
  created_at: string;
}

export const dashboardApi = {
  stats: async (): Promise<DashboardStats> =>
    (await apiClient.get('/api/v1/admin/dashboard/stats')).data.data,

  activity: async (limit = 15): Promise<ActivityEvent[]> =>
    (await apiClient.get('/api/v1/admin/dashboard/activity', { params: { limit } })).data.data,
};
