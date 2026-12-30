'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { apiErrorMessage } from '@/lib/api/auth';
import { dashboardApi, type ActivityEvent, type DashboardStats } from '@/lib/api/dashboard';

function Tile({ label, value, growth, href }: { label: string; value: string; growth?: number; href?: string }) {
  const tile = (
    <Card className={`h-full rounded-md shadow-none ${href ? 'transition-colors hover:bg-accent' : ''}`}>
      <CardContent className="space-y-1">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-3xl font-semibold tracking-tight">{value}</p>
        {!!growth && (
          <p className="text-xs text-muted-foreground">
            {growth > 0 ? '▲' : '▼'} {Math.abs(growth)}% since last month
          </p>
        )}
      </CardContent>
    </Card>
  );
  return href ? <Link href={href}>{tile}</Link> : tile;
}

// ponytail: no revenue chart while payments are off (GET /admin/dashboard/revenue-chart is ready for it)
export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    Promise.all([dashboardApi.stats(), dashboardApi.activity()])
      .then(([s, a]) => {
        setStats(s);
        setActivity(a);
        setError('');
      })
      .catch((e) => setError(apiErrorMessage(e, 'Failed to load the dashboard')));
  }, [attempt]);

  if (error) {
    return (
      <div className="space-y-3 py-16 text-center">
        <p className="text-muted-foreground">{error}</p>
        <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>
          Try again
        </Button>
      </div>
    );
  }
  if (!stats) return <div className="py-16 text-center text-muted-foreground">Loading dashboard...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile
          label="Creators"
          value={stats.total_creators.toLocaleString('en-IN')}
          growth={stats.creator_growth_pct}
          href="/creators"
        />
        <Tile
          label="Fans"
          value={stats.active_fans.toLocaleString('en-IN')}
          growth={stats.fan_growth_pct}
          href="/fans"
        />
        <Tile
          label="Creator earnings this month"
          value={`₹${stats.creator_earnings_this_month.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}
          growth={stats.earnings_growth_pct}
        />
        <Tile
          label="Payouts waiting"
          value={stats.pending_payouts_count.toLocaleString('en-IN')}
          href="/payouts"
        />
      </div>

      <Card className="rounded-md shadow-none">
        <CardHeader>
          <h2 className="font-semibold">Recent activity</h2>
        </CardHeader>
        <CardContent>
          {activity.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing yet</p>
          ) : (
            <ul className="divide-y text-sm">
              {activity.map((event) => (
                <li key={event.id} className="flex justify-between gap-4 py-2.5">
                  <span>{event.description}</span>
                  <time className="shrink-0 text-xs text-muted-foreground">
                    {format(new Date(event.created_at), 'd MMM, h:mm a')}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
