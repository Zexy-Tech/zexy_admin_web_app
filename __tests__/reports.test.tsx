import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import ReportsPage from '@/app/(dashboard)/reports/page';
import { reportsApi, type Report } from '@/lib/api/reports';

const report: Report = {
  id: 4, target_type: 'content', target_id: 12, reason: 'spam', details: 'Fake giveaway', status: 'open',
  created_at: '2026-12-31T10:00:00Z', reporter_uid: 8, reporter_name: 'Asha', reporter_role: 'fan', reported_uid: 3,
  reported_name: 'Priya', reported_role: 'creator', content_title: 'Win a phone', content_removed: false,
  media: [{ url: '/media/serve/abc', media_type: 'image' }],
};

beforeEach(() => {
  vi.spyOn(reportsApi, 'list').mockResolvedValue({
    reports: [report, { ...report, id: 5, target_type: 'user', media: [] }], total: 2,
  });
  vi.spyOn(reportsApi, 'resolve').mockResolvedValue({ ...report, status: 'actioned' });
});
afterEach(cleanup);

it('removes a reported post only after confirmation', async () => {
  render(<ReportsPage />);
  const [remove, ...others] = await screen.findAllByRole('button', { name: 'Remove post' });
  expect(others).toHaveLength(0); // the account report has no post to remove
  expect(screen.getByRole('link', { name: 'View image 1' }).getAttribute('href')).toMatch(/^https?:.*\/media\/serve\/abc$/);
  expect(screen.getAllByRole('link', { name: 'Asha' })[0].getAttribute('href')).toBe('/fans/8');
  expect(screen.getAllByRole('link', { name: 'Priya' })[0].getAttribute('href')).toBe('/creators/3');
  fireEvent.click(remove);
  expect(reportsApi.resolve).not.toHaveBeenCalled();
  fireEvent.click(screen.getAllByRole('button', { name: 'Remove post' })[1]);
  await waitFor(() => expect(reportsApi.resolve).toHaveBeenCalledWith(4, 'remove_content'));
  await waitFor(() => expect(reportsApi.list).toHaveBeenCalledTimes(2));
});
