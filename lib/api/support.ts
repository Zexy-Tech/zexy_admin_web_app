import { apiClient } from './client';

export interface SupportMessage {
  id: number;
  sender_uid: number;
  receiver_uid: number;
  body: string;
  message_type: string;
  created_at: string;
  sender_name?: string | null;
  sender_username?: string | null;
  receiver_name?: string | null;
  receiver_username?: string | null;
}

export const supportApi = {
  /** Uid of the Support account the admin writes as. */
  supportUid: async (): Promise<number> =>
    (await apiClient.get('/api/v1/common/config')).data.data.support_uid,

  /** Latest message of every person who has a thread with Support, newest first. */
  threads: async (): Promise<SupportMessage[]> =>
    (await apiClient.get('/api/v1/admin/support/threads')).data.data,

  /** Newest 200 messages, oldest first. */
  thread: async (uid: number): Promise<SupportMessage[]> =>
    (await apiClient.get(`/api/v1/admin/support/thread/${uid}`)).data.data,

  send: async (uid: number, body: string): Promise<SupportMessage> =>
    (await apiClient.post('/api/v1/admin/support/send', { other_uid: uid, body })).data.data,
};
