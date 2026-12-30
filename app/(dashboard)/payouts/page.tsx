'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { EmptyStatePlaceholder } from '@/components/ui/empty-state-placeholder';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { apiErrorMessage } from '@/lib/api/auth';
import { payoutsApi, type Payout, type PayoutStatus } from '@/lib/api/payouts';

const LIMIT = 20;
const HEADERS = ['Creator', 'Contact', 'Amount', 'Requested', 'Status', 'Actions'];
const STATUS: Record<PayoutStatus, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'bg-amber-100 text-amber-700' },
  processing: { label: 'Processing', className: 'bg-blue-100 text-blue-700' },
  completed: { label: 'Paid', className: 'bg-green-100 text-green-700' },
  failed: { label: 'Failed', className: 'bg-red-100 text-red-700' },
};

const rupees = (amount: number) =>
  `₹${(amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const formatDate = (value?: string | null) => {
  const date = new Date(value ?? '');
  return isNaN(date.getTime()) ? '-' : format(date, 'd MMM yyyy, h:mm a');
};

const creatorName = (p: Payout) =>
  p.creator_name || p.creator_username || `Creator #${p.creator_uid}`;

export default function PayoutsPage() {
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<PayoutStatus | 'all'>('pending');
  const [page, setPage] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [action, setAction] = useState<{ payout: Payout; status: 'completed' | 'failed' } | null>(
    null
  );
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let stale = false; // the filter or page changed before this response arrived
    payoutsApi
      .list({ status: status === 'all' ? undefined : status, limit: LIMIT, offset: page * LIMIT })
      .then((response) => {
        if (stale) return;
        setPayouts(response.payouts ?? []);
        setTotal(response.total ?? 0);
      })
      .catch((error) => {
        if (stale) return;
        toast.error(apiErrorMessage(error, 'Failed to load payouts'));
        setPayouts([]);
        setTotal(0);
      })
      .finally(() => {
        if (!stale) setLoading(false);
      });
    return () => {
      stale = true;
    };
  }, [status, page, reloadKey]);

  const reload = () => setReloadKey((key) => key + 1);

  const openAction = (payout: Payout, next: 'completed' | 'failed') => {
    setReason('');
    setAction({ payout, status: next });
  };

  const handleConfirm = async () => {
    if (!action || saving) return;
    try {
      setSaving(true);
      await payoutsApi.settle(
        action.payout.id,
        action.status === 'completed'
          ? { status: 'completed' }
          : { status: 'failed', failure_reason: reason.trim() }
      );
      toast.success(action.status === 'completed' ? 'Payout marked as paid' : 'Payout marked as failed');
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Failed to update payout'));
    } finally {
      setSaving(false);
      setAction(null);
      // Settling the last row of a later page would otherwise leave an empty page
      if (payouts.length === 1 && page > 0) setPage(page - 1);
      else reload();
    }
  };

  const failing = action?.status === 'failed';

  return (
    <div className="space-y-6">
      <div className="text-sm">
        <Link href="/" className="font-medium text-slate-800 hover:text-slate-950">
          Dashboard
        </Link>
        <span className="mx-2">{'>'}</span>
        <span className="font-medium text-slate-400">Payouts</span>
      </div>

      <Card className="rounded-md border border-slate-200 shadow-none">
        <CardHeader className="pb-2">
          <div className="mb-3 flex items-center justify-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">Payouts</h1>
            <Button
              variant="outline"
              size="icon"
              onClick={reload}
              className="h-8 w-8 border-slate-200"
              title="Refresh"
            >
              <i className="fa-solid fa-rotate-right text-xs" aria-hidden="true" />
            </Button>
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-slate-500">
              <span className="font-semibold text-slate-700">{total}</span>{' '}
              {total === 1 ? 'request' : 'requests'}
            </p>
            <select
              aria-label="Filter by status"
              value={status}
              onChange={(e) => {
                setPage(0);
                setStatus(e.target.value as PayoutStatus | 'all');
              }}
              className="h-8 min-w-20 rounded border border-slate-200 bg-white px-2 text-xs"
            >
              <option value="pending">Pending</option>
              <option value="completed">Paid</option>
              <option value="failed">Failed</option>
              <option value="all">All</option>
            </select>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="py-8 text-center text-muted-foreground">Loading payouts...</div>
          ) : payouts.length === 0 ? (
            <EmptyStatePlaceholder
              icon={Wallet}
              title={status === 'pending' ? 'No payouts waiting' : 'No payouts found'}
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow className="border-y border-slate-200 bg-slate-50">
                    {HEADERS.map((h) => (
                      <TableHead
                        key={h}
                        className="h-9 px-4 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-500"
                      >
                        {h}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payouts.map((p) => (
                    <TableRow key={p.id} className="border-slate-100 text-center text-slate-700">
                      <TableCell className="px-4">
                        <Link href={`/creators/${p.creator_uid}`} className="font-medium hover:underline">
                          {creatorName(p)}
                        </Link>
                      </TableCell>
                      <TableCell className="px-4 text-xs">
                        <div>{p.creator_email || '-'}</div>
                        {p.creator_mobile && <div>{p.creator_mobile}</div>}
                      </TableCell>
                      <TableCell className="px-4 font-semibold">{rupees(p.amount)}</TableCell>
                      <TableCell className="px-4 text-xs">{formatDate(p.requested_at)}</TableCell>
                      <TableCell className="px-4">
                        <Badge
                          variant="secondary"
                          className={`h-6 rounded-full px-2.5 ${STATUS[p.status]?.className ?? ''}`}
                        >
                          {STATUS[p.status]?.label ?? p.status}
                        </Badge>
                        {p.failure_reason && (
                          <div className="mx-auto mt-1 max-w-52 whitespace-normal text-xs text-slate-500">
                            {p.failure_reason}
                          </div>
                        )}
                        {p.completed_at && (
                          <div className="mt-1 text-xs text-slate-500">{formatDate(p.completed_at)}</div>
                        )}
                      </TableCell>
                      <TableCell className="px-4">
                        {p.status === 'pending' || p.status === 'processing' ? (
                          <div className="flex justify-center gap-1.5">
                            <Button
                              size="sm"
                              className="bg-green-600 text-white hover:bg-green-700"
                              onClick={() => openAction(p, 'completed')}
                            >
                              Mark paid
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-red-200 text-red-600 hover:bg-red-50"
                              onClick={() => openAction(p, 'failed')}
                            >
                              Mark failed
                            </Button>
                          </div>
                        ) : (
                          '-'
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
                <div className="text-xs text-muted-foreground">
                  Showing {page * LIMIT + 1} to {Math.min((page + 1) * LIMIT, total)} of {total}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => setPage(page - 1)}
                    disabled={page === 0}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => setPage(page + 1)}
                    disabled={(page + 1) * LIMIT >= total}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <ConfirmationDialog
        open={!!action}
        onOpenChange={(open) => !open && !saving && setAction(null)}
        onConfirm={handleConfirm}
        title={failing ? 'Mark payout as failed' : 'Mark payout as paid'}
        description={
          action
            ? failing
              ? `${rupees(action.payout.amount)} goes back to ${creatorName(action.payout)}'s balance. This cannot be undone.`
              : `Confirm only after you have sent ${rupees(action.payout.amount)} to ${creatorName(action.payout)}. This does not transfer money and cannot be undone.`
            : ''
        }
        confirmText={saving ? 'Saving...' : failing ? 'Mark failed' : 'Mark paid'}
        confirmIcon={failing ? 'fa-solid fa-ban' : 'fa-solid fa-check'}
        confirmDisabled={saving || (failing && !reason.trim())}
        variant={failing ? 'destructive' : 'default'}
      >
        {failing && (
          <div className="mt-4 space-y-1.5">
            <Label htmlFor="failure-reason">Reason (the creator will see this)</Label>
            <Input
              id="failure-reason"
              value={reason}
              maxLength={255}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Bank account details are incorrect"
            />
          </div>
        )}
      </ConfirmationDialog>
    </div>
  );
}
