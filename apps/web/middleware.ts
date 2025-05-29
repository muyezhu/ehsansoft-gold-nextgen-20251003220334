import { NextRequest, NextResponse } from 'next/server';
import { auth0 } from './lib/auth0-client';
import { generateRequestId } from './lib/utils/requestId';
import { locales, type AppLocale } from './i18n/config';
import { rateLimit } from './middleware/rateLimit';

// Type for supported locales
type Locale = string;

// Check if a user is verified
function isVerified(user: any): boolean {
  return user && user.email_verified === true;
}

// Check if user has admin role - enhanced with multiple checks
function isAdmin(user: any): boolean {
  if (!user) return false;
  
  // Track all admin indicators to log which one matched
  const adminIndicators: string[] = [];
  
  // Check if user has admin role from Auth0 user_metadata
  if (user.user_metadata && user.user_metadata.role === 'admin') {
    adminIndicators.push('user_metadata.role');
    return true;
  }
  
  // Check for Auth0 namespaced claims (more secure, recommended approach)
  const namespace = process.env.NEXT_PUBLIC_AUTH0_NAMESPACE || 'https://melligold.com';
  if (user[`${namespace}/roles`] && Array.isArray(user[`${namespace}/roles`]) && 
      user[`${namespace}/roles`].includes('admin')) {
    adminIndicators.push(`${namespace}/roles`);
    return true;
  }
  
  // Check for permissions that imply admin access
  if (user[`${namespace}/permissions`] && Array.isArray(user[`${namespace}/permissions`])) {
    const adminPermissions = ['manage:users', 'read:admin-panel', 'manage:settings'];
    const hasAdminPermission = adminPermissions.some(p => user[`${namespace}/permissions`].includes(p));
    
    if (hasAdminPermission) {
      adminIndicators.push(`${namespace}/permissions`);
      return true;
    }
  }
  
  // Check regular roles claim (fallback)
  if (user.roles && Array.isArray(user.roles) && user.roles.includes('admin')) {
    adminIndicators.push('roles');
    return true;
  }
  
  // Check app_metadata (Auth0 convention for server-controlled metadata)
  if (user.app_metadata && user.app_metadata.is_admin === true) {
    adminIndicators.push('app_metadata.is_admin');
    return true;
  }
  
  // Log the check result for debugging
  console.debug('Admin check failed for user', { 
    userId: user.sub || user.id,
    email: user.email,
    checkedProperties: [
      'user_metadata.role', 
      `${namespace}/roles`,
      `${namespace}/permissions`,
      'roles',
      'app_metadata.is_admin'
    ]
  });
  
  return false;
}

/**
 * Match a request with preferred locale
 * @param request Next.js request
 * @returns Preferred locale
 */
function getLocale(request: NextRequest): AppLocale {
  // For header parsing - using simple approach instead of Negotiator
  const acceptLanguage = request.headers.get('accept-language') || '';
  const parsedLanguages = acceptLanguage
    .split(',')
    .map(lang => lang.split(';')[0].trim());

  // Get locale from cookie
  const localeCookie = request.cookies.get('NEXT_LOCALE');
  if (localeCookie?.value && locales.includes(localeCookie.value as AppLocale)) {
    return localeCookie.value as AppLocale;
  }

  // If no locale found or invalid, try to match from Accept-Language header
  const defaultLocale: AppLocale = 'en';
  
  // Find the first language in the Accept-Language header that matches our supported locales
  const matchedLocale = parsedLanguages.find(lang => 
    locales.includes(lang as AppLocale));
  
  return (matchedLocale as AppLocale) || defaultLocale;
}

export async function middleware(request: NextRequest) {
  try {
    // Generate a request ID for tracing
    const requestId = generateRequestId();
    
    // Check rate limits for API routes before any other processing
    if (request.nextUrl.pathname.startsWith('/api/')) {
      const rateLimitResponse = await rateLimit(request);
      if (rateLimitResponse) {
        // If rate limited, return the response with appropriate headers
        return rateLimitResponse;
      }
    }
    
    // Use Auth0 middleware for authentication
    const response = await auth0.middleware(request);
    
    // Get the user from the session
    const session = await auth0.getSession(request);
    const user = session?.user;
    
    // Get the current path
    const path = request.nextUrl.pathname;
    
    // Enhanced admin route protection
    if (path.startsWith('/admin') || path.startsWith('/api/admin')) {
      // Check for presence of user first
      if (!user) {
        console.warn(`Unauthenticated admin access attempt: ${path}`, { 
          requestId,
          ip: request.ip || request.headers.get('x-forwarded-for') || 'unknown'
        });
        return NextResponse.redirect(new URL('/api/auth/login?returnTo=/admin', request.url));
      }
      
      // Check if user has admin role
      if (!isAdmin(user)) {
        // Log detailed information about the unauthorized attempt
        console.warn(`Unauthorized admin access attempt: ${path}`, { 
          userId: user.sub || user.id,
          email: user.email,
          roles: user.roles || [],
          requestId,
          ip: request.ip || request.headers.get('x-forwarded-for') || 'unknown'
        });
        
        // Redirect to unauthorized page
        return NextResponse.redirect(new URL('/unauthorized', request.url));
      }
      
      // Log successful admin access for audit purposes
      console.info(`Admin access: ${path}`, {
        userId: user.sub || user.id,
        email: user.email,
        requestId
      });
    }
  
    // List of routes that require verified email
    const verificationRequiredRoutes = [
      '/trading',
      '/funds/deposit',
      '/funds/withdraw',
      '/automatic-buysell',
      '/api/wallet/withdraw',
      '/api/orders/create',
      '/api/trading',
    ];
    
    // Check if the current path requires verification
    const requiresVerification = verificationRequiredRoutes.some(route => path.startsWith(route));

    // If accessing a route that requires verification but user is not verified, redirect to verification page
    if (requiresVerification && user && !isVerified(user)) {
      console.warn(`Unverified user attempting to access: ${path}`, { 
        userId: user.sub || user.id, 
        email: user.email,
        requestId
      });
      return NextResponse.redirect(new URL('/account/verify-email', request.url));
    }
    
    // For API requests, add the request ID and user ID to the headers
    if (path.startsWith('/api/')) {
      const newResponse = NextResponse.next();
      
      // Add request ID for audit tracing
      newResponse.headers.set('X-Request-ID', requestId);
      
      // Add user ID if available, for audit logging
      if (user && (user.sub || user.id)) {
        newResponse.headers.set('X-User-ID', user.sub || user.id);
      }
      
      return newResponse;
    }
    
    // Skip middleware for public files, static assets, etc.
    if (
      path.startsWith('/_next') ||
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
    console.error('Middleware error:', error);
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