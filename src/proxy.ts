import { NextResponse, type NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/auth/require-admin';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Always allow the hidden login page, with noindex header
  if (pathname === '/adalah/login' || pathname === '/adalah/login/') {
    const res = NextResponse.next();
    res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    return res;
  }

  // Guard /admin, /admin/*, /adalah, /adalah/*, /finance, and /finance/* (requires valid session + admin_roles)
  const auth = await requireAdmin(request);
  if (!auth.ok || !auth.proxyResponse) {
    return NextResponse.rewrite(new URL('/_not-found', request.url), { status: 404 });
  }

  auth.proxyResponse.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  return auth.proxyResponse;
}

export const config = {
  matcher: [
    '/admin',
    '/admin/:path*',
    '/adalah',
    '/adalah/:path*',
    '/finance',
    '/finance/:path*',
  ],
};
