'use client';

import { useState, useEffect } from 'react';
import { 
  Crown, 
  Sparkles, 
  ShieldCheck, 
  TrendingUp, 
  RefreshCw, 
  Save, 
  RotateCcw, 
  AlertCircle,
  CheckCircle2,
  XCircle,
  IndianRupee,
  Layers,
  ArrowRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle,
  CardFooter 
} from '@/components/ui/card';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { toast } from 'sonner';
import { zexyPlanApi, ZexyPlanSettings } from '@/lib/api/zexy-plan';

export default function ZexyPlanPage() {
  const [settings, setSettings] = useState<ZexyPlanSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form states
  const [plusPrice, setPlusPrice] = useState<string>('999');
  const [freePlanLimit, setFreePlanLimit] = useState<string>('1');
  const [plusPlanLimit, setPlusPlanLimit] = useState<string>('5');

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const data = await zexyPlanApi.getSettings();
      setSettings(data);
      setPlusPrice(data.plus_price_inr.toString());
      setFreePlanLimit(data.free_creator_max_subscriptions.toString());
      setPlusPlanLimit(data.plus_creator_max_subscriptions.toString());
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.response?.data?.error?.message || 'Failed to load Zexy Plan settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleReset = () => {
    if (!settings) return;
    setPlusPrice(settings.plus_price_inr.toString());
    setFreePlanLimit(settings.free_creator_max_subscriptions.toString());
    setPlusPlanLimit(settings.plus_creator_max_subscriptions.toString());
    toast.info('Form reset to saved settings');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    const priceNum = parseFloat(plusPrice);
    const freeLimitNum = parseInt(freePlanLimit, 10);
    const plusLimitNum = parseInt(plusPlanLimit, 10);

    if (isNaN(priceNum) || priceNum < 0) {
      toast.error('Please enter a valid price (minimum ₹0)');
      return;
    }
    if (isNaN(freeLimitNum) || freeLimitNum < 1) {
      toast.error('Free creators plan limit must be at least 1');
      return;
    }
    if (isNaN(plusLimitNum) || plusLimitNum < 1) {
      toast.error('Plus creators plan limit must be at least 1');
      return;
    }
    if (plusLimitNum < freeLimitNum) {
      toast.error('Plus creators plan limit should be greater than or equal to free creators limit');
      return;
    }

    try {
      setSaving(true);
      const updated = await zexyPlanApi.updateSettings({
        plus_price_inr: priceNum,
        free_creator_max_subscriptions: freeLimitNum,
        plus_creator_max_subscriptions: plusLimitNum,
      });

      setSettings(updated);
      setPlusPrice(updated.plus_price_inr.toString());
      setFreePlanLimit(updated.free_creator_max_subscriptions.toString());
      setPlusPlanLimit(updated.plus_creator_max_subscriptions.toString());

      toast.success('Zexy Plan settings updated successfully!');
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.response?.data?.error?.message || 'Failed to update Zexy Plan settings');
    } finally {
      setSaving(false);
    }
  };

  const isDirty = settings && (
    parseFloat(plusPrice) !== settings.plus_price_inr ||
    parseInt(freePlanLimit, 10) !== settings.free_creator_max_subscriptions ||
    parseInt(plusPlanLimit, 10) !== settings.plus_creator_max_subscriptions
  );

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-bold tracking-tight">Zexy Plan Management</h1>
            <Badge variant="outline" className="gap-1 border-primary/30 text-primary">
              <Crown className="w-3.5 h-3.5" />
              Platform Tiers
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1 text-sm">
            Configure Zexy Plus membership pricing, free creator plan creation allowances, and tier limits.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={fetchSettings} 
            disabled={loading}
            className="gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Zexy Plus Price
            </CardTitle>
            <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500">
              <IndianRupee className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? (
                <div className="h-7 w-24 bg-muted animate-pulse rounded" />
              ) : (
                `₹${settings?.plus_price_inr ?? 999}`
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Monthly creator subscription
            </p>
          </CardContent>
        </Card>

        <Card className="border shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Free Plan Creation Limit
            </CardTitle>
            <div className="p-2 bg-blue-500/10 rounded-lg text-blue-500">
              <Layers className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? (
                <div className="h-7 w-16 bg-muted animate-pulse rounded" />
              ) : (
                `${settings?.free_creator_max_subscriptions ?? 1} Plan${(settings?.free_creator_max_subscriptions ?? 1) > 1 ? 's' : ''}`
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              For normal (free) creators
            </p>
          </CardContent>
        </Card>

        <Card className="border shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Plus Plan Creation Limit
            </CardTitle>
            <div className="p-2 bg-purple-500/10 rounded-lg text-purple-500">
              <Crown className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? (
                <div className="h-7 w-16 bg-muted animate-pulse rounded" />
              ) : (
                `${settings?.plus_creator_max_subscriptions ?? 5} Plans`
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              For Zexy Plus creators
            </p>
          </CardContent>
        </Card>

        <Card className="border shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Plus Revenue Bonus
            </CardTitle>
            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500">
              <TrendingUp className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">
              {loading ? (
                <div className="h-7 w-16 bg-muted animate-pulse rounded" />
              ) : (
                `+${settings?.tier_limits?.plus?.revenue_share_bonus ?? 2}%`
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Extra creator payout share
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Form & Overview Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Settings Form */}
        <Card className="lg:col-span-6 border shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              Manage Pricing & Limits
            </CardTitle>
            <CardDescription>
              Changes applied here take effect immediately in checkout, payments, and plan creation checks.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleSave}>
            <CardContent className="space-y-6">
              {/* Plus Membership Price */}
              <div className="space-y-2">
                <Label htmlFor="plus-price" className="text-sm font-medium flex items-center justify-between">
                  <span>Zexy Plus Membership Price (INR)</span>
                  <Badge variant="secondary" className="font-normal text-xs">Monthly</Badge>
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold">
                    ₹
                  </span>
                  <Input
                    id="plus-price"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="999.00"
                    value={plusPrice}
                    onChange={(e) => setPlusPrice(e.target.value)}
                    className="pl-8 text-base font-semibold"
                    disabled={loading || saving}
                    required
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  The amount creators are charged when purchasing or renewing Zexy Plus for 30 days.
                </p>
              </div>

              {/* Free Creators Plan Limit */}
              <div className="space-y-2">
                <Label htmlFor="free-limit" className="text-sm font-medium flex items-center justify-between">
                  <span>Free Creators’ Plan Creation Limit</span>
                  <Badge variant="outline" className="font-normal text-xs">Normal Tier</Badge>
                </Label>
                <Input
                  id="free-limit"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="1"
                  value={freePlanLimit}
                  onChange={(e) => setFreePlanLimit(e.target.value)}
                  className="text-base font-semibold"
                  disabled={loading || saving}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Maximum number of active subscription tiers a free creator is permitted to offer fans simultaneously.
                </p>
              </div>

              {/* Plus Creators Plan Limit */}
              <div className="space-y-2">
                <Label htmlFor="plus-limit" className="text-sm font-medium flex items-center justify-between">
                  <span>Plus Creators’ Plan Creation Limit</span>
                  <Badge variant="default" className="font-normal text-xs bg-amber-600">Plus Tier</Badge>
                </Label>
                <Input
                  id="plus-limit"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="5"
                  value={plusPlanLimit}
                  onChange={(e) => setPlusPlanLimit(e.target.value)}
                  className="text-base font-semibold"
                  disabled={loading || saving}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Maximum number of active subscription tiers a Plus member can create and offer fans.
                </p>
              </div>

              {isDirty && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>You have unsaved changes. Click &quot;Save Changes&quot; to apply them.</span>
                </div>
              )}
            </CardContent>

            <CardFooter className="flex items-center justify-between border-t pt-4">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleReset}
                disabled={!isDirty || saving || loading}
                className="gap-2 text-muted-foreground"
              >
                <RotateCcw className="w-4 h-4" />
                Reset
              </Button>
              <Button
                type="submit"
                disabled={saving || loading || !isDirty}
                className="gap-2"
              >
                {saving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Changes
                  </>
                )}
              </Button>
            </CardFooter>
          </form>
        </Card>

        {/* Tier Comparison & Details */}
        <div className="lg:col-span-6 space-y-6">
          <Card className="border shadow-xs">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-500" />
                Tier Feature Breakdown
              </CardTitle>
              <CardDescription>
                Compare benefits and limits between Normal (Free) and Zexy Plus tiers.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Feature / Limit</TableHead>
                    <TableHead className="text-center">Free (Normal)</TableHead>
                    <TableHead className="text-center bg-primary/5 font-semibold text-primary">
                      Zexy Plus
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium">Monthly Price</TableCell>
                    <TableCell className="text-center font-semibold text-muted-foreground">
                      ₹0 (Free)
                    </TableCell>
                    <TableCell className="text-center font-bold text-amber-600 bg-primary/5">
                      ₹{plusPrice || (settings?.plus_price_inr ?? 999)}
                    </TableCell>
                  </TableRow>

                  <TableRow>
                    <TableCell className="font-medium">Creator Plan Limit</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline">{freePlanLimit} Plan{(parseInt(freePlanLimit, 10) || 1) > 1 ? 's' : ''}</Badge>
                    </TableCell>
                    <TableCell className="text-center bg-primary/5">
                      <Badge variant="default" className="bg-purple-600">
                        {plusPlanLimit} Plans
                      </Badge>
                    </TableCell>
                  </TableRow>

                  <TableRow>
                    <TableCell className="font-medium">Shop Products Limit</TableCell>
                    <TableCell className="text-center">
                      {settings?.tier_limits?.normal?.max_products ?? 3} Products
                    </TableCell>
                    <TableCell className="text-center font-semibold bg-primary/5">
                      {settings?.tier_limits?.plus?.max_products ?? 15} Products
                    </TableCell>
                  </TableRow>

                  <TableRow>
                    <TableCell className="font-medium">Social Links Limit</TableCell>
                    <TableCell className="text-center">
                      {settings?.tier_limits?.normal?.max_social_links ?? 3} Links
                    </TableCell>
                    <TableCell className="text-center font-semibold bg-primary/5">
                      {settings?.tier_limits?.plus?.max_social_links ?? 18} Links
                    </TableCell>
                  </TableRow>

                  <TableRow>
                    <TableCell className="font-medium">Revenue Share Bonus</TableCell>
                    <TableCell className="text-center text-muted-foreground">0.0%</TableCell>
                    <TableCell className="text-center font-semibold text-emerald-600 bg-primary/5">
                      +{settings?.tier_limits?.plus?.revenue_share_bonus ?? 2}%
                    </TableCell>
                  </TableRow>

                  <TableRow>
                    <TableCell className="font-medium">AI Coach / Assistant</TableCell>
                    <TableCell className="text-center">
                      <XCircle className="w-4 h-4 mx-auto text-muted-foreground" />
                    </TableCell>
                    <TableCell className="text-center bg-primary/5">
                      <CheckCircle2 className="w-4 h-4 mx-auto text-emerald-500" />
                    </TableCell>
                  </TableRow>

                  <TableRow>
                    <TableCell className="font-medium">Custom Profile Themes</TableCell>
                    <TableCell className="text-center">
                      <XCircle className="w-4 h-4 mx-auto text-muted-foreground" />
                    </TableCell>
                    <TableCell className="text-center bg-primary/5">
                      <CheckCircle2 className="w-4 h-4 mx-auto text-emerald-500" />
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Integration Status Card */}
          <Card className="border shadow-xs bg-muted/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <ArrowRight className="w-4 h-4 text-primary" />
                API Enforcement Notes
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-2">
              <p>
                • <strong>Plan Creation Limits:</strong> Enforced by backend service <code>SubscriptionPlanService.create</code>. Free creators exceeding the configured limit will receive error code <code>SUBS_007</code>.
              </p>
              <p>
                • <strong>Checkout Price:</strong> Used directly by <code>/creator/platform/plus/checkout</code> when a creator upgrades.
              </p>
              {settings?.updated_at && (
                <p className="pt-2 text-[11px] text-muted-foreground/80 border-t">
                  Last updated: {new Date(settings.updated_at).toLocaleString()}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
