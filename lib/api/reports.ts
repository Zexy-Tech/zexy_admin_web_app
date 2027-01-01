import { config } from '@/lib/config';
import { apiClient } from './client';

export type ReportStatus = 'open' | 'actioned' | 'dismissed';
export type ReportAction = 'remove_content' | 'resolve' | 'dismiss';

export interface Report {
  id: number;
  target_type: 'content' | 'user';
  target_id: number;
  reason: string;
  details?: string | null;
  status: ReportStatus;
  urgent?: boolean;
  created_at: string;
  resolved_at?: string | null;
  reporter_uid: number;
  reporter_name?: string | null;
  reporter_role?: string;
  reported_uid: number;
  reported_name?: string | null;
  reported_role: string;
  content_title?: string | null;
  content_description?: string | null;
  content_removed: boolean;
  media: { url: string; media_type: string }[];
}

export const reportsApi = {
  list: async (params: {
    status?: ReportStatus;
    limit: number;
    offset: number;
  }): Promise<{ reports: Report[]; total: number }> => {
    const response = await apiClient.get('/api/v1/admin/reports', { params });
    return response.data.data;
  },

  resolve: async (id: number, action: ReportAction): Promise<Report> => {
    const response = await apiClient.put(`/api/v1/admin/reports/${id}`, { action });
    return response.data.data;
  },
};

export const mediaHref = (url: string) =>
  url.startsWith('/') ? `${config.apiBaseUrl}${url}` : url;
