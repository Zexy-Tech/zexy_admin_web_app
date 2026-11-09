'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, Loader2, ShieldCheck, Users, Wallet } from 'lucide-react';
import { Logo } from '@/components/logo';
import { GoogleLogo } from '@/components/google-logo';
import { authApi, apiErrorMessage } from '@/lib/api/auth';
import { signInWithGoogle, preloadGoogleSignIn } from '@/lib/firebase';
import { useAuth } from '@/lib/hooks/useAuth';
import { toast } from 'sonner';
import { ThemeToggle } from '@/components/theme-toggle';

const HIGHLIGHTS = [
  { Icon: Users, title: 'Creators & fans', text: 'Review, activate and manage every account.' },
  { Icon: Bell, title: 'Campaigns', text: 'Reach the right audience with push notifications.' },
  { Icon: Wallet, title: 'Plans & payments', text: 'Keep pricing and revenue in one view.' },
] as const;

// Google is the only login (same API as the fan/creator apps). Admins never sign up:
// a Google account that isn't a pre-created admin just gets an error.
export default function LoginPage() {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { login } = useAuth();

  useEffect(preloadGoogleSignIn, []);

  const handleGoogle = async () => {
    setIsLoading(true);
    try {
      const data = await authApi.google(await signInWithGoogle());
      login(data.access_token, { id: '', role: data.role || 'admin' });
      if (data.refresh_token) localStorage.setItem('refresh_token', data.refresh_token);
      if (data.session_token) localStorage.setItem('session_token', data.session_token);
      toast.success('Welcome back!');
      router.push('/notification_list');
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') toast.info('Google sign-in was cancelled');
      else toast.error(apiErrorMessage(error, (error as Error)?.message || 'Google sign-in failed'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-background text-foreground lg:grid-cols-2">
      {/* Brand panel (desktop) — same purple gradient in both themes */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-violet-700 via-purple-700 to-fuchsia-600 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-white/10 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-16 size-96 rounded-full bg-pink-400/20 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
            <Logo size="sm" />
          </div>
          <span className="text-lg font-semibold tracking-tight">Zexy Admin</span>
        </div>

        <div className="relative max-w-md space-y-8">
          <h1 className="text-4xl font-bold leading-tight tracking-tight">
            Everything that keeps Zexy running, in one place.
          </h1>
          <ul className="space-y-5">
            {HIGHLIGHTS.map(({ Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/15 ring-1 ring-white/20">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div>
                  <p className="font-semibold">{title}</p>
                  <p className="text-sm text-white/75">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/60">© 2026 Zexy · Internal tool</p>
      </aside>

      {/* Sign-in */}
      <main className="relative flex items-center justify-center overflow-hidden p-6">
        <div aria-hidden className="pointer-events-none absolute -top-32 left-1/2 size-[420px] -translate-x-1/2 rounded-full bg-purple-500/10 blur-3xl lg:hidden" />
        <div className="absolute right-4 top-4">
          <ThemeToggle />
        </div>

        <div className="relative w-full max-w-sm">
          <div className="mb-8 flex flex-col items-center text-center lg:items-start lg:text-left">
            <div className="mb-6 grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-purple-500/15 to-fuchsia-500/15 ring-1 ring-purple-500/20 lg:hidden">
              <Logo size="md" />
            </div>
            <h2 className="text-3xl font-bold tracking-tight">Welcome back</h2>
            <p className="mt-2 text-muted-foreground">Sign in with your admin Google account to continue.</p>
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={isLoading}
            className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-zinc-200 bg-white text-sm font-semibold text-zinc-900 shadow-sm transition hover:bg-zinc-50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.99] disabled:opacity-60 dark:border-transparent"
          >
            {isLoading ? <Loader2 className="size-5 animate-spin" /> : <GoogleLogo className="size-5" />}
            {isLoading ? 'Signing you in…' : 'Continue with Google'}
          </button>

          <div className="mt-6 flex items-start gap-3 rounded-xl border border-border bg-muted/50 p-4 text-sm">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-500" aria-hidden />
            <p className="text-muted-foreground">
              Only invited admin accounts can sign in. No passwords. Access is tied to your Google account.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
