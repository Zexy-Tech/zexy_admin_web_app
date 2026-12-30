import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import PayoutsPage from '@/app/(dashboard)/payouts/page';
import { payoutsApi, type Payout } from '@/lib/api/payouts';

const payout: Payout = {
  id: 7, creator_uid: 3, creator_name: 'Priya', creator_email: 'priya@example.com',
  amount: 1600.5, status: 'pending', requested_at: '2026-12-30T10:00:00Z',
};

beforeEach(() => {
  vi.spyOn(payoutsApi, 'list').mockResolvedValue({ payouts: [payout], total: 1 });
  vi.spyOn(payoutsApi, 'settle').mockResolvedValue({ ...payout, status: 'completed' });
});
afterEach(cleanup);

it('marks a payout paid only after confirmation', async () => {
  render(<PayoutsPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Mark paid' }));
  expect(payoutsApi.settle).not.toHaveBeenCalled();
  expect(screen.getByRole('dialog').textContent).toContain('₹1,600.5');
  fireEvent.click(screen.getAllByRole('button', { name: 'Mark paid' })[1]);
  await waitFor(() => expect(payoutsApi.settle).toHaveBeenCalledWith(7, { status: 'completed' }));
  await waitFor(() => expect(payoutsApi.list).toHaveBeenCalledTimes(2));
});

it('requires a reason to mark a payout failed', async () => {
  render(<PayoutsPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Mark failed' }));
  const confirm = screen.getAllByRole('button', { name: 'Mark failed' })[1] as HTMLButtonElement;
  expect(confirm.disabled).toBe(true);
  fireEvent.change(screen.getByLabelText(/Reason/), { target: { value: ' Wrong UPI ID ' } });
  fireEvent.click(confirm);
  await waitFor(() =>
    expect(payoutsApi.settle).toHaveBeenCalledWith(7, { status: 'failed', failure_reason: 'Wrong UPI ID' })
  );
});
