import { apiClient } from './client';

export interface TierLimitDetails {
  max_subscriptions: number;
  max_products: number;
  max_social_links: number;
  revenue_share_bonus: number;
  ai_enabled: boolean;
  custom_theme_enabled: boolean;
  price_inr: number;
}

export interface ZexyPlanSettings {
  status: string;
  plus_price_inr: number;
  free_creator_max_subscriptions: number;
  plus_creator_max_subscriptions: number;
  tier_limits: {
    normal: TierLimitDetails;
    plus: TierLimitDetails;
  };
  updated_at: string | null;
}

export interface UpdateZexyPlanPayload {
  plus_price_inr?: number;
  free_creator_max_subscriptions?: number;
  plus_creator_max_subscriptions?: number;
}

export const zexyPlanApi = {
  getSettings: async (): Promise<ZexyPlanSettings> => {
    const response = await apiClient.get('/api/v1/admin/zexy-plan');
    return response.data.data;
  },

  updateSettings: async (payload: UpdateZexyPlanPayload): Promise<ZexyPlanSettings> => {
    const response = await apiClient.put('/api/v1/admin/zexy-plan', payload);
    return response.data.data;
  },
};
