import { NextRequest, NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { auth0 } from './lib/auth0-client';
import { generateRequestId } from './lib/utils/requestId';
import { locales, Locale } from './i18n/config';
import Negotiator from 'negotiator';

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

/**
 * Match a request with preferred locale
 * @param request Next.js request
 * @returns Preferred locale
 */
function getLocale(request: NextRequest): Locale {
  // Negotiator expects plain object so we need to transform headers
  const negotiatorHeaders: Record<string, string> = {};
  request.headers.forEach((value, key) => (negotiatorHeaders[key] = value));

  // Use negotiator and intl-locale-matcher to get best locale
  let languages = new Negotiator({ headers: negotiatorHeaders }).languages();
  const defaultLocale: Locale = 'en'; // Default locale if no match

  // Get locale from cookie
  const localeCookie = request.cookies.get('NEXT_LOCALE');
  if (localeCookie?.value && locales.includes(localeCookie.value as Locale)) {
    return localeCookie.value as Locale;
  }

  // If no locale found or invalid, try to match from Accept-Language header
  return (languages.find(lang => 
    locales.includes(lang as Locale)) as Locale) || defaultLocale;
}

export async function middleware(request: NextRequest) {
  try {
    // Generate a request ID for tracing
    const requestId = generateRequestId();
    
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
    
    // For API requests, add the request ID and user ID to the headers
    if (path.startsWith('/api/')) {
      const newResponse = NextResponse.next();
      
      // Add request ID for audit tracing
      newResponse.headers.set('X-Request-ID', requestId);
      
      // Add user ID if available, for audit logging
      if (user && user.id) {
        newResponse.headers.set('X-User-ID', user.id);
      }
      
      return newResponse;
    }
    
    // Skip middleware for api routes, public files, static assets, etc.
    if (
      path.startsWith('/_next') ||
      path.startsWith('/api') ||
      path.startsWith('/static') ||
      path.includes('.') ||
      path.startsWith('/favicon.ico')
    ) {
      return NextResponse.next();
    }

    // Check if pathname already has a locale
    const pathnameHasLocale = locales.some(
      locale => path.startsWith(`/${locale}/`) || path === `/${locale}`
    );

    if (pathnameHasLocale) {
      // If pathname has locale, allow it to pass through
      return NextResponse.next();
    }

    // Get the preferred locale
    const locale = getLocale(request);

    // Rewrite the path to include the locale
    return NextResponse.redirect(
      new URL(
        `/${locale}${path.startsWith('/') ? path : `/${path}`}${
          request.nextUrl.search
        }`,
        request.url
      )
    );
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
    // Add all API routes for request ID tracking
    '/api/:path*',
  ]
};