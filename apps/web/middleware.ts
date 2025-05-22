import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { auth0 } from './lib/auth0-client';

// Check if a user is verified
function isVerified(user: any): boolean {
  return user && user.email_verified === true;
}

// Check if user has admin role
function isAdmin(user: any): boolean {
  // Check if user has admin role from Auth0
  if (user && user.user_metadata && user.user_metadata.role === 'admin') {
    return true;
  }
  
  // If using Auth0 namespaced claims
  const namespace = process.env.NEXT_PUBLIC_AUTH0_NAMESPACE || 'https://melligold.com';
  if (user && user[`${namespace}/roles`] && user[`${namespace}/roles`].includes('admin')) {
    return true;
  }
  
  // If using regular roles claim
  if (user && user.roles && user.roles.includes('admin')) {
    return true;
  }
  
  return false;
}

export async function middleware(request: NextRequest) {
  try {
    // Use Auth0 middleware for authentication
    const response = await auth0.middleware(request);
    
    // Get the user from the session
    const session = await auth0.getSession(request);
    const user = session?.user;
    
    // Get the current path
    const path = request.nextUrl.pathname;
    
    // Check if the route requires admin access
    if (path.startsWith('/admin') || path.startsWith('/api/admin')) {
      // If no user or not an admin, redirect to unauthorized page
      if (!user || !isAdmin(user)) {
        return NextResponse.redirect(new URL('/unauthorized', request.url));
      }
    }
  
    // List of routes that require verified email
    const verificationRequiredRoutes = [
      '/trading',
      '/funds/deposit',
      '/funds/withdraw',
      '/automatic-buysell',
    ];
    
    // Check if the current path requires verification
    const requiresVerification = verificationRequiredRoutes.some(route => path.startsWith(route));

    // If accessing a route that requires verification but user is not verified, redirect to verification page
    if (requiresVerification && user && !isVerified(user)) {
      return NextResponse.redirect(new URL('/account/verify-email', request.url));
    }
    
    // Continue with the request
    return NextResponse.next();
  } catch (error) {
    console.error('Auth0 middleware error:', error);
    // Return a redirect to login page or a generic error response
    return NextResponse.redirect(new URL('/api/auth/login', request.url));
  }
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
    // Admin routes
    '/admin/:path*',
    // API routes
    '/api/user/:path*',
    '/api/wallet/:path*',
    '/api/trading/:path*',
    '/api/funds/:path*',
  ]
};