import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const ACCESS_COOKIE = 'cv_access';
const REFRESH_COOKIE = 'cv_refresh';
const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Enforce CSRF Origin check on browser state-changing API mutations
  if (pathname.startsWith('/api')) {
    if (STATE_CHANGING_METHODS.has(req.method)) {
      const origin = req.headers.get('origin');
      const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
      if (origin && host) {
        try {
          const originHost = new URL(origin).host.toLowerCase();
          const expectedHost = host.split(',')[0].trim().toLowerCase();
          if (originHost !== expectedHost) {
            return NextResponse.json(
              { ok: false, error: { code: 'CSRF_ORIGIN_MISMATCH', message: 'Cross-origin mutation rejected' } },
              { status: 403 }
            );
          }
        } catch {
          return NextResponse.json(
            { ok: false, error: { code: 'CSRF_INVALID_ORIGIN', message: 'Invalid request origin' } },
            { status: 403 }
          );
        }
      }
    }
    return NextResponse.next();
  }

  // Exclude public assets, static files, and _next
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/public') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // 1. Public CV route: /cv/public/[slug] NEVER requires auth, and marks noindex for privacy
  if (pathname.startsWith('/cv/public/')) {
    const res = NextResponse.next();
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return res;
  }

  const token = req.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  const isAuthenticated = Boolean(token);
  const hasResumableSession = Boolean(token || refreshToken);

  // 2. Auth routes
  const isAuthRoute =
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/verify-otp' ||
    pathname === '/forgot-password' ||
    pathname === '/reset-password';

  if (isAuthRoute) {
    if (isAuthenticated) {
      return NextResponse.redirect(new URL('/dashboard', req.url));
    }
    return NextResponse.next();
  }

  // 3. Admin routes: require session cookie (access or resumable refresh cookie)
  if (pathname.startsWith('/admin') && pathname !== '/admin/login-redirect') {
    if (!hasResumableSession) {
      const loginUrl = new URL('/login', req.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  // 4. Protected user app routes
  const isProtectedAppRoute =
    pathname === '/dashboard' ||
    pathname === '/account' ||
    pathname === '/jobs' ||
    pathname === '/cv/new' ||
    (pathname.startsWith('/cv/') && !pathname.startsWith('/cv/public/'));

  if (isProtectedAppRoute && !hasResumableSession) {
    const loginUrl = new URL('/login', req.url);
    const fullTarget = req.nextUrl.search ? `${pathname}${req.nextUrl.search}` : pathname;
    loginUrl.searchParams.set('redirect', fullTarget);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/:path*', '/((?!_next/static|_next/image|favicon.ico).*)'],
};
