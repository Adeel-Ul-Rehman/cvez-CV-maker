'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAppDispatch } from '@/store/hooks';
import { fetchMe } from '@/store/slices/authSlice';
import { api, ApiError } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { toastSuccess, toastError } from '@/components/ui/toast';
import { Mail, Lock } from 'lucide-react';

import { Suspense } from 'react';
import { Spinner } from '@/components/ui/spinner';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const redirectParam = searchParams.get('redirect');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const authError = searchParams.get('auth_error');

  React.useEffect(() => {
    if (authError) {
      if (authError === 'invalid_state') {
        setError('Authentication session timed out. Please try signing in with Google again.');
      } else if (authError === 'token_exchange_failed') {
        setError('Google sign in failed during token exchange. Please ensure your Google Client Secret is correct and the Authorized Redirect URI is configured.');
      } else if (authError === 'google_not_configured') {
        setError('Google Sign-In is not configured yet. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in environment variables.');
      } else {
        setError(`Google sign in error: ${authError}`);
      }
    }
  }, [authError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please provide both email and password.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res: any = await api.post('/api/auth/login', { email, password });
      toastSuccess('Welcome back!', 'Signed in successfully.');

      const user = res?.user || res?.data?.user;
      const safeRedirect =
        redirectParam &&
        redirectParam.startsWith('/') &&
        !redirectParam.startsWith('//') &&
        !redirectParam.startsWith('/\\')
          ? redirectParam
          : null;
      const targetUrl = safeRedirect || (user?.role === 'admin' ? '/admin/dashboard' : '/dashboard');

      // Refresh auth state in store
      dispatch(fetchMe());

      // Hard redirect to ensure fresh cookies are sent and dashboard renders immediately
      window.location.href = targetUrl;
    } catch (err: any) {
      const msg = err instanceof ApiError ? err.message : 'Invalid credentials. Please try again.';
      setError(msg);
      toastError('Sign in failed', msg);
      setLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    window.location.href = '/api/auth/google/start';
  };

  return (
    <Card className="w-full shadow-[0_10px_40px_rgba(15,23,42,0.06)] dark:shadow-none border-slate-200/90 dark:border-slate-800/90">
      <CardHeader className="text-center pb-3 pt-7">
        <CardTitle className="text-2xl font-bold font-display tracking-tight">Welcome back</CardTitle>
        <CardDescription>Sign in to manage your CVs, exports, and job matches</CardDescription>
      </CardHeader>

      <CardContent>
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs font-medium text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leftIcon={<Mail className="h-4 w-4" />}
          />

          <div className="space-y-1">
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
            />
            <div className="flex justify-end pt-1">
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-primary-600 dark:text-primary-400 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
          </div>

          <Button type="submit" variant="primary" size="md" fullWidth loading={loading}>
            Sign In
          </Button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200 dark:border-slate-800" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white dark:bg-slate-900 px-2 text-slate-400">Or continue with</span>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="md"
          fullWidth
          onClick={handleGoogleSignIn}
          leftIcon={
            <svg className="h-4 w-4 shrink-0 inline-block" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
          }
          className="flex flex-row items-center justify-center flex-nowrap whitespace-nowrap font-medium h-10 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-xs"
        >
          <span className="whitespace-nowrap">Continue with Google</span>
        </Button>
      </CardContent>

      <CardFooter className="justify-center border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
        New here?{' '}
        <Link href="/register" className="ml-1 text-primary-600 dark:text-primary-400 font-semibold hover:underline">
          Create free account
        </Link>
      </CardFooter>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center flex justify-center"><Spinner size="lg" /></div>}>
      <LoginForm />
    </Suspense>
  );
}
