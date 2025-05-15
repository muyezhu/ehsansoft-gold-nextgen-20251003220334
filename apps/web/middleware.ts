import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getSession, withMiddlewareAuthRequired } from '@auth0/nextjs-auth0/edge';

// Check if a user is verified
function isVerified(user: any): boolean {
  return user && user.email_verified === true;
}

export async function middleware(request: NextRequest) {
  // Get the Auth0 session
  const { user } = await getSession(request, new Response());
  
  // Get the current path
  const path = request.nextUrl.pathname;
  
  // List of protected routes that require authentication
  const protectedRoutes = [
    '/dashboard',
    '/wallet',
    '/activity',
    '/trading',
    '/funds',
    '/delivery',
    '/profile',
    '/security',
    '/automatic-buysell',
    '/fast-buy',
  ];
  
  // List of routes that require verified email
  const verificationRequiredRoutes = [
    '/trading',
    '/funds/deposit',
    '/funds/withdraw',
    '/automatic-buysell',
  ];
  
  // Check if the current path is protected
  const isProtectedRoute = protectedRoutes.some(route => path.startsWith(route));
  
  // Check if the current path requires verification
  const requiresVerification = verificationRequiredRoutes.some(route => path.startsWith(route));

  // If accessing a protected route and not logged in, redirect to login
  if (isProtectedRoute && !user) {
    const loginUrl = new URL('/api/auth/login', request.url);
    loginUrl.searchParams.set('returnTo', path);
    return NextResponse.redirect(loginUrl);
  }
  
  // If accessing a route that requires verification but user is not verified, redirect to verification page
  if (requiresVerification && user && !isVerified(user)) {
    return NextResponse.redirect(new URL('/account/verify-email', request.url));
  }
  
  // Continue with the request
  return NextResponse.next();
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
    '/profile/:path*',
    '/security/:path*',
    '/automatic-buysell/:path*',
    '/fast-buy/:path*',
    // API routes
    '/api/user/:path*',
    '/api/wallet/:path*',
    '/api/trading/:path*',
    '/api/funds/:path*',
  ]
}; 