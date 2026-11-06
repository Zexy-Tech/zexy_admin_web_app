'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Logo } from '@/components/logo';
import { authApi, apiErrorMessage } from '@/lib/api/auth';
import { useAuth } from '@/lib/hooks/useAuth';
import { toast } from 'sonner';
import { ThemeToggle } from '@/components/theme-toggle';

// Same single form as the fan/creator apps: username first, then 4-digit PIN.
// Admins never sign up — an unknown username just shows an error.
export default function LoginPage() {
  const [step, setStep] = useState<'username' | 'pin'>('username');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { login } = useAuth();

  const handleUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = username.trim();
    if (!u) return;
    setIsLoading(true);
    try {
      const res = await authApi.identify(u);
      if (res.exists) setStep('pin');
      else toast.error(res.message);
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Could not check username'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const data = await authApi.login(username.trim(), pin);
      login(data.access_token, { id: '', name: username.trim(), role: data.role || 'admin' });
      if (data.refresh_token) localStorage.setItem('refresh_token', data.refresh_token);
      if (data.session_token) localStorage.setItem('session_token', data.session_token);
      toast.success('Login successful!');
      router.push('/notification_list');
    } catch (error) {
      setPin('');
      toast.error(apiErrorMessage(error, 'Incorrect username or PIN'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-muted/20 p-4">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <Card className="w-full max-w-md shadow-2xl border-2">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <Logo size="lg" />
          </div>
          <CardTitle className="text-3xl font-bold">Zexy Admin</CardTitle>
          <CardDescription className="text-base">
            {step === 'username' ? 'Enter your admin username' : `Enter your 4-digit PIN for ${username.trim()}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {step === 'username' ? (
            <form onSubmit={handleUsername} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  autoCapitalize="none"
                  autoFocus
                  required
                  maxLength={50}
                  className="h-11"
                />
              </div>
              <Button type="submit" className="w-full h-11" disabled={isLoading || !username.trim()}>
                {isLoading ? 'Checking...' : 'Continue'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              {/* Hidden username keeps password managers pairing the credentials. */}
              <input type="hidden" name="username" autoComplete="username" value={username} readOnly />
              <div className="space-y-2">
                <Label htmlFor="pin">4-Digit PIN</Label>
                <Input
                  id="pin"
                  type="password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  inputMode="numeric"
                  maxLength={4}
                  autoComplete="current-password"
                  autoFocus
                  required
                  className="h-11"
                />
              </div>
              <div className="flex items-center justify-between text-sm">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setStep('username');
                    setPin('');
                  }}
                >
                  <ArrowLeft className="mr-1 h-4 w-4" />
                  Change username
                </Button>
              </div>
              <Button type="submit" className="w-full h-11" disabled={isLoading || pin.length !== 4}>
                {isLoading ? 'Logging in...' : 'Log In'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
