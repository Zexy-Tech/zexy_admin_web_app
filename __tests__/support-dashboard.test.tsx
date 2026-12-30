import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import DashboardPage from '@/app/(dashboard)/page';
import SupportPage from '@/app/(dashboard)/support/page';
import { dashboardApi } from '@/lib/api/dashboard';
import { supportApi, type SupportMessage } from '@/lib/api/support';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const msg = (id: number, from: number, to: number, body: string): SupportMessage => ({
  id, sender_uid: from, receiver_uid: to, body, message_type: 'text', created_at: '2026-12-30T10:00:00Z',
  sender_name: from === 1 ? 'Zexy Support' : `Fan ${from}`, receiver_name: to === 1 ? 'Zexy Support' : `Fan ${to}`,
});

it('support: flags threads waiting for a reply, opens one and replies', async () => {
  vi.spyOn(supportApi, 'supportUid').mockResolvedValue(1);
  vi.spyOn(supportApi, 'threads').mockResolvedValue([msg(3, 8, 1, 'Help me'), msg(2, 1, 9, 'Solved')]);
  const thread = vi.spyOn(supportApi, 'thread').mockResolvedValue([msg(3, 8, 1, 'Help me')]);
  const send = vi.spyOn(supportApi, 'send').mockResolvedValue(msg(4, 1, 8, 'Sure'));
  render(<SupportPage />);

  const waiting = await screen.findByRole('button', { name: /Fan 8/ });
  expect(waiting.textContent).toContain('Needs reply');
  expect(screen.getByRole('button', { name: /Fan 9/ }).textContent).not.toContain('Needs reply');

  fireEvent.click(waiting);
  const box = (await screen.findByLabelText('Reply')) as HTMLTextAreaElement;
  fireEvent.change(box, { target: { value: '  Sure ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  await waitFor(() => expect(send).toHaveBeenCalledWith(8, 'Sure'));
  await waitFor(() => expect(box.value).toBe(''));
  expect(thread).toHaveBeenCalledTimes(2);
});

it('support: a failed reply keeps the text', async () => {
  vi.spyOn(supportApi, 'supportUid').mockResolvedValue(1);
  vi.spyOn(supportApi, 'threads').mockResolvedValue([msg(3, 8, 1, 'Help me')]);
  vi.spyOn(supportApi, 'thread').mockResolvedValue([]);
  vi.spyOn(supportApi, 'send').mockRejectedValue(new Error('offline'));
  render(<SupportPage />);
  fireEvent.click(await screen.findByRole('button', { name: /Fan 8/ }));
  const box = (await screen.findByLabelText('Reply')) as HTMLTextAreaElement;
  fireEvent.change(box, { target: { value: 'Sure' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  await waitFor(() => expect((screen.getByRole('button', { name: 'Send' }) as HTMLButtonElement).disabled).toBe(false));
  expect(box.value).toBe('Sure');
});

it('dashboard: shows stats and activity, and can retry after a failure', async () => {
  const stats = vi.spyOn(dashboardApi, 'stats').mockRejectedValueOnce(new Error('down'));
  vi.spyOn(dashboardApi, 'activity').mockResolvedValue([
    { id: 1, description: '@fan subscribed to @priya (Gold)', created_at: '2026-12-30T10:00:00Z' },
  ]);
  render(<DashboardPage />);
  const retry = await screen.findByRole('button', { name: 'Try again' });
  stats.mockResolvedValue({
    total_creators: 12, active_fans: 123456, creator_earnings_this_month: 1600.5, pending_payouts_count: 2,
    creator_growth_pct: 20, fan_growth_pct: 0, earnings_growth_pct: -5,
  });
  fireEvent.click(retry);
  expect(await screen.findByText('1,23,456')).toBeTruthy();
  expect(screen.getByText('▲ 20% since last month')).toBeTruthy();
  expect(screen.getByText('@fan subscribed to @priya (Gold)')).toBeTruthy();
});
