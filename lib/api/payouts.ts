import { apiClient } from './client';

export type PayoutStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface Payout {
  id: number;
  creator_uid: number;
  creator_name?: string | null;
  creator_username?: string | null;
  creator_email?: string | null;
  creator_mobile?: string | null;
  amount: number;
  status: PayoutStatus;
  failure_reason?: string | null;
  requested_at: string;
  completed_at?: string | null;
}

export const payoutsApi = {
  list: async (params: {
    status?: PayoutStatus;
    limit: number;
    offset: number;
  }): Promise<{ payouts: Payout[]; total: number }> => {
    const response = await apiClient.get('/api/v1/admin/payouts', { params });
    return response.data.data;
  },

  settle: async (
    id: number,
    payload: { status: 'completed' } | { status: 'failed'; failure_reason: string }
  ): Promise<Payout> => {
    const response = await apiClient.put(`/api/v1/admin/payouts/${id}`, payload);
    return response.data.data;
  },
};
