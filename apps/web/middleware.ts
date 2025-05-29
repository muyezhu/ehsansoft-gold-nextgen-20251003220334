import { NextRequest, NextResponse } from 'next/server';
import { getSession, withMiddlewareAuthRequired } from '@auth0/nextjs-auth0/edge';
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

// Admin-only paths that require admin access
const ADMIN_PATHS = [
  '/admin',
  '/admin/',
  '/api/admin'
];

// Paths that require authentication
const PROTECTED_PATHS = [
  '/dashboard',
  '/profile',
  '/settings',
  '/wallet',
  '/trading',
  '/account',
  '/api/user',
  '/api/wallet',
  '/api/orders'
];

// Paths that should be excluded from authentication checks
const PUBLIC_PATHS = [
  '/',
  '/auth',
  '/api/auth',
  '/login',
  '/register',
  '/api/public',
  '/about-us',
  '/contact-us',
  '/faq',
  '/_next',
  '/images',
  '/fonts',
  '/favicon.ico',
  '/robots.txt',
  '/sitemap.xml'
];

/**
 * Check if the path is public and doesn't require authentication
 */
function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(path => 
    pathname === path || 
    pathname.startsWith(`${path}/`) ||
    pathname.match(/\.(css|js|ico|png|jpg|jpeg|svg|gif|webp|woff|woff2|ttf|json)$/)
  );
}

/**
 * Check if the path requires authentication
 */
function requiresAuth(pathname: string): boolean {
  return PROTECTED_PATHS.some(path => 
    pathname === path || 
    pathname.startsWith(`${path}/`)
  );
}

/**
 * Check if the path requires admin role
 */
function requiresAdmin(pathname: string): boolean {
  return ADMIN_PATHS.some(path => 
    pathname === path || 
    pathname.startsWith(`${path}/`)
  );
}

/**
 * Check if the user has admin role
 */
function checkAdminRole(user: any): boolean {
  if (!user) return false;
  
  // Check for Auth0 namespaced roles
  const namespace = process.env.NEXT_PUBLIC_AUTH0_NAMESPACE || 'https://melligold.com';
  
  if (user[`${namespace}/roles`] && 
      Array.isArray(user[`${namespace}/roles`]) && 
      user[`${namespace}/roles`].includes('admin')) {
    return true;
  }
  
  // Check for permissions that imply admin access
  if (user[`${namespace}/permissions`] && Array.isArray(user[`${namespace}/permissions`])) {
    const adminPermissions = ['manage:users', 'read:admin-panel', 'manage:settings'];
    return adminPermissions.some(p => user[`${namespace}/permissions`].includes(p));
  }
  
  // Fallback to other checks
  if (user.roles && Array.isArray(user.roles) && user.roles.includes('admin')) {
    return true;
  }
  
  if (user.app_metadata && user.app_metadata.is_admin === true) {
    return true;
  }
  
  return false;
}

/**
 * Check if the path requires email verification
 */
function requiresEmailVerification(pathname: string): boolean {
  // Sensitive paths that require verified email
  const verificationRequiredPaths = [
    '/wallet/withdraw',
    '/settings/security',
    '/api/wallet/withdraw',
    '/api/user/settings'
  ];
  
  return verificationRequiredPaths.some(path => 
    pathname === path || 
    pathname.startsWith(`${path}/`)
  );
}

/**
 * Redirect to login page
 */
function redirectToLogin(req: NextRequest): NextResponse {
  const returnTo = encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.redirect(new URL(`/api/auth/login?returnTo=${returnTo}`, req.url));
}

/**
 * Add security headers to response
 */
function addSecurityHeaders(res: NextResponse): void {
  // Set security headers
  const headers = res.headers;
  
  // Content Security Policy
  headers.set('Content-Security-Policy', 
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.auth0.com https://js.stripe.com; " +
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "font-src 'self' https://fonts.gstatic.com; " + 
    "img-src 'self' data: https://*.auth0.com https://*.gravatar.com; " +
    "connect-src 'self' https://*.auth0.com https://api.melligold.com; " +
    "frame-src 'self' https://*.auth0.com https://js.stripe.com;"
  );
  
  // Prevent MIME type sniffing
  headers.set('X-Content-Type-Options', 'nosniff');
  
  // Prevent XSS attacks
  headers.set('X-XSS-Protection', '1; mode=block');
  
  // Control iframe embedding
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  
  // HSTS (only in production)
  if (process.env.NODE_ENV === 'production') {
    headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }
  
  // Referrer policy
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Permissions policy
  headers.set('Permissions-Policy', 
    'camera=(), microphone=(), geolocation=(self), interest-cohort=()'
  );
}

/**
 * Middleware function that runs before each request
 */
export default withMiddlewareAuthRequired(async function middleware(req) {
  const res = NextResponse.next();
  const pathname = req.nextUrl.pathname;
  
  // Add security headers to all responses
  addSecurityHeaders(res);
  
  // Skip authentication checks for public paths
  if (isPublicPath(pathname)) {
    return res;
  }
  
  try {
    // Get user session
    const session = await getSession(req, res);
    const user = session?.user;
    
    // Check if path requires authentication
    if (requiresAuth(pathname) && !user) {
      // Redirect to login page if not authenticated
      return redirectToLogin(req);
    }
    
    // Check if path requires admin role
    if (requiresAdmin(pathname)) {
      // Check if user is admin
      const isAdmin = checkAdminRole(user);
      
      if (!isAdmin) {
        // Redirect to unauthorized page if not admin
        return NextResponse.redirect(new URL('/unauthorized', req.url));
      }
    }
    
    // Check if email verification is required for this path
    if (requiresEmailVerification(pathname) && user && !user.email_verified) {
      // Redirect to email verification page
      return NextResponse.redirect(new URL('/account/verify-email', req.url));
    }
    
    return res;
  } catch (error) {
    console.error('Middleware error:', error);
    return res;
  }
});

// Configure paths that the middleware should run for
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
};