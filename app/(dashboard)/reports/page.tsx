'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { Flag } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { EmptyStatePlaceholder } from '@/components/ui/empty-state-placeholder';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { apiErrorMessage } from '@/lib/api/auth';
import {
  mediaHref,
  reportsApi,
  type Report,
  type ReportAction,
  type ReportStatus,
} from '@/lib/api/reports';

const LIMIT = 20;
const HEADERS = ['Reported', 'Reason', 'Reported by', 'Date', 'Status', 'Actions'];
const STATUS: Record<ReportStatus, { label: string; className: string }> = {
  open: { label: 'Open', className: 'bg-amber-100 text-amber-700' },
  actioned: { label: 'Handled', className: 'bg-green-100 text-green-700' },
  dismissed: { label: 'Dismissed', className: 'bg-slate-100 text-slate-600' },
};
const REASONS: Record<string, string> = {
  minor_safety: 'Child safety',
  sexual: 'Sexual content',
  harassment: 'Harassment or hate',
  violence: 'Violence or threats',
  impersonation: 'Impersonation',
  copyright: 'Copyright',
  spam: 'Spam or scam',
  other: 'Something else',
};
const ACTIONS: Record<ReportAction, { button: string; title: string; description: string; done: string }> = {
  remove_content: {
    button: 'Remove post',
    title: 'Remove this post?',
    description:
      'The post and its files are deleted for everyone and every open report about it is closed. This cannot be undone.',
    done: 'Post removed',
  },
  resolve: {
    button: 'Mark handled',
    title: 'Mark as handled?',
    description:
      'Use this after acting on the report yourself, such as deleting the account from its page. This only closes the report.',
    done: 'Report marked as handled',
  },
  dismiss: {
    button: 'Dismiss',
    title: 'Dismiss this report?',
    description: 'Closes the report without taking any action.',
    done: 'Report dismissed',
  },
};

/** Who it is, linked to their page, and whether they are a fan or a creator. */
function Person({ uid, name, role }: { uid: number; name?: string | null; role?: string }) {
  const label = name || `User #${uid}`;
  if (role !== 'creator' && role !== 'fan') return <span className="font-medium">{label}</span>;
  return (
    <>
      <Link href={`/${role}s/${uid}`} className="font-medium hover:underline">
        {label}
      </Link>
      <div className="text-xs text-slate-500">{role === 'creator' ? 'Creator' : 'Fan'}</div>
    </>
  );
}

const formatDate = (value?: string | null) => {
  const date = new Date(value ?? '');
  return isNaN(date.getTime()) ? '-' : format(date, 'd MMM yyyy, h:mm a');
};

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<ReportStatus | 'all'>('open');
  const [page, setPage] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [pending, setPending] = useState<{ report: Report; action: ReportAction } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let stale = false; // the filter or page changed before this response arrived
    reportsApi
      .list({ status: status === 'all' ? undefined : status, limit: LIMIT, offset: page * LIMIT })
      .then((response) => {
        if (stale) return;
        setReports(response.reports ?? []);
        setTotal(response.total ?? 0);
      })
      .catch((error) => {
        if (stale) return;
        toast.error(apiErrorMessage(error, 'Failed to load reports'));
        setReports([]);
        setTotal(0);
      })
      .finally(() => {
        if (!stale) setLoading(false);
      });
    return () => {
      stale = true;
    };
  }, [status, page, reloadKey]);

  const handleConfirm = async () => {
    if (!pending || saving) return;
    try {
      setSaving(true);
      await reportsApi.resolve(pending.report.id, pending.action);
      toast.success(ACTIONS[pending.action].done);
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Failed to update the report'));
    } finally {
      setSaving(false);
      setPending(null);
      setPage(0); // removing a post can close several reports, so later pages may no longer exist
      setReloadKey((key) => key + 1);
    }
  };

  const action = pending ? ACTIONS[pending.action] : null;

  return (
    <div className="space-y-6">
      <div className="text-sm">
        <Link href="/" className="font-medium text-slate-800 hover:text-slate-950">
          Dashboard
        </Link>
        <span className="mx-2">{'>'}</span>
        <span className="font-medium text-slate-400">Reports</span>
      </div>

      <Card className="rounded-md border border-slate-200 shadow-none">
        <CardHeader className="pb-2">
          <h1 className="mb-3 text-center text-2xl font-semibold tracking-tight">Reports</h1>
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-slate-500">
              <span className="font-semibold text-slate-700">{total}</span>{' '}
              {total === 1 ? 'report' : 'reports'}
            </p>
            <select
              aria-label="Filter by status"
              value={status}
              onChange={(e) => {
                setPage(0);
                setStatus(e.target.value as ReportStatus | 'all');
              }}
              className="h-8 min-w-20 rounded border border-slate-200 bg-white px-2 text-xs"
            >
              <option value="open">Open</option>
              <option value="actioned">Handled</option>
              <option value="dismissed">Dismissed</option>
              <option value="all">All</option>
            </select>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="py-8 text-center text-muted-foreground">Loading reports...</div>
          ) : reports.length === 0 ? (
            <EmptyStatePlaceholder
              icon={Flag}
              title={status === 'open' ? 'No reports waiting' : 'No reports found'}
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
                  {reports.map((r) => (
                    <TableRow key={r.id} className="border-slate-100 text-center text-slate-700">
                      <TableCell className="max-w-64 whitespace-normal px-4">
                        <Person uid={r.reported_uid} name={r.reported_name} role={r.reported_role} />
                        {r.target_type === 'content' && (
                          <div className="mt-1 text-xs text-slate-500">
                            <div>Post: {r.content_title || `#${r.target_id}`}</div>
                            {r.content_description && (
                              <div className="line-clamp-2">{r.content_description}</div>
                            )}
                            {r.content_removed && <div className="text-red-600">Removed</div>}
                            {(r.media ?? []).map((m, i) => (
                              <a
                                key={m.url}
                                href={mediaHref(m.url)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mr-2 text-blue-600 hover:underline"
                              >
                                View {m.media_type} {i + 1}
                              </a>
                            ))}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="max-w-64 whitespace-normal px-4">
                        <div className={r.urgent ? 'font-semibold text-red-600' : ''}>
                          {REASONS[r.reason] ?? r.reason}
                        </div>
                        {r.urgent && <div className="text-xs text-red-600">Act within 2 hours</div>}
                        {r.details && (
                          <div className="mt-1 break-words text-xs text-slate-500">{r.details}</div>
                        )}
                      </TableCell>
                      <TableCell className="px-4">
                        <Person uid={r.reporter_uid} name={r.reporter_name} role={r.reporter_role} />
                      </TableCell>
                      <TableCell className="px-4 text-xs">{formatDate(r.created_at)}</TableCell>
                      <TableCell className="px-4">
                        <Badge
                          variant="secondary"
                          className={`h-6 rounded-full px-2.5 ${STATUS[r.status]?.className ?? ''}`}
                        >
                          {STATUS[r.status]?.label ?? r.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-4">
                        {r.status === 'open' ? (
                          <div className="flex justify-center gap-1.5">
                            {r.target_type === 'content' && !r.content_removed && (
                              <Button
                                size="sm"
                                className="bg-red-600 text-white hover:bg-red-700"
                                onClick={() => setPending({ report: r, action: 'remove_content' })}
                              >
                                {ACTIONS.remove_content.button}
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setPending({ report: r, action: 'resolve' })}
                            >
                              {ACTIONS.resolve.button}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setPending({ report: r, action: 'dismiss' })}
                            >
                              {ACTIONS.dismiss.button}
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
        open={!!pending}
        onOpenChange={(open) => !open && !saving && setPending(null)}
        onConfirm={handleConfirm}
        title={action?.title ?? ''}
        description={action?.description ?? ''}
        confirmText={saving ? 'Saving...' : action?.button}
        confirmIcon={pending?.action === 'remove_content' ? 'fa-regular fa-trash-can' : 'fa-solid fa-check'}
        confirmDisabled={saving}
        variant={pending?.action === 'remove_content' ? 'destructive' : 'default'}
      />
    </div>
  );
}
