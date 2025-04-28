import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Import auth0 but don't use it yet to prevent errors
// import { auth0 } from './src/lib/auth0';

export async function middleware(request: NextRequest) {
  const response = NextResponse.next();
  
  // BYPASS AUTHENTICATION: Return directly without redirecting
  // This will allow access to all routes without authentication
  return response;

  /* Commented out original authentication code
  const supabase = createMiddlewareClient({ req: request, res: response });
  
  // Refresh session if expired
  await supabase.auth.getSession();
  
  // Get the current session
  const {
    data: { session },
  } = await supabase.auth.getSession();
  
  // Check if the route is protected
  const isProtectedRoute = [
    '/dashboard',
    '/funds',
    '/wallet',
    '/activity',
    '/delivery',
    '/profile',
    '/security',
    '/automatic-buysell',
    '/fast-buy',
  ].some(route => request.nextUrl.pathname.startsWith(route));
  
  // API routes are also protected
  const isProtectedAPI = request.nextUrl.pathname.startsWith('/api/');
  
  // If accessing a protected route and not signed in, redirect to login
  if ((isProtectedRoute || isProtectedAPI) && !session) {
    const redirectUrl = new URL('/account/login', request.url);
    redirectUrl.searchParams.set('redirectedFrom', request.nextUrl.pathname);
    return NextResponse.redirect(redirectUrl);
  }
  
  // If accessing login/signup while already logged in, redirect to dashboard
  const isAuthRoute = ['/account/login', '/account/signup'].includes(request.nextUrl.pathname);
  if (isAuthRoute && session) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }
  
  return response;
  */
}

export const config = {
  matcher: [
    // Protected routes that require authentication
    '/dashboard/:path*',
    '/wallet/:path*',
    '/activity/:path*',
    '/trading/:path*',
    '/funds/:path*',
    '/delivery/:path*',
    '/security/:path*',
    '/automatic-buysell/:path*',
    '/fast-buy/:path*'
  ]
}; 