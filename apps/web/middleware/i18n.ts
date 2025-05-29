import { NextRequest, NextResponse } from 'next/server';
import acceptLanguage from 'accept-language';
import { locales, isRtlLocale, AppLocale } from '@/i18n/config';

// Configure accept-language
acceptLanguage.languages(locales as unknown as string[]);

// Language cookie name
export const LANGUAGE_COOKIE = 'NEXT_LOCALE';
// Default cookie max age is 30 days
const COOKIE_MAX_AGE = 30 * 24 * 60 * 60;

/**
 * i18n middleware
 * 
 * This middleware handles language selection and routing:
 * 1. Checks the URL for a locale prefix
 * 2. If not found, checks cookies for a saved preference
 * 3. If not found, checks the Accept-Language header
 * 4. Defaults to 'en' if no match
 * 
 * It also sets the HTML dir attribute for RTL languages.
 */
export function middleware(request: NextRequest) {
  // Skip middleware if the request is for an asset or API route
  if (
    request.nextUrl.pathname.startsWith('/_next') ||
    request.nextUrl.pathname.includes('/api/') ||
    request.nextUrl.pathname.includes('.') // Skip files like favicon.ico, manifest.json, etc.
  ) {
    return NextResponse.next();
  }

  // Get the pathname of the request (e.g. /, /about, /dashboard)
  let pathname = request.nextUrl.pathname;

  // Check if the pathname already has a locale
  const pathnameHasLocale = locales.some(
    locale => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );

  // If there's no locale in the pathname
  if (!pathnameHasLocale) {
    let locale: AppLocale;
    
    // Get locale from cookie if available
    const cookieLocale = request.cookies.get(LANGUAGE_COOKIE)?.value as AppLocale | undefined;
    if (cookieLocale && locales.includes(cookieLocale)) {
      locale = cookieLocale;
    } else {
      // Get locale from Accept-Language header
      const acceptLanguageHeader = request.headers.get('accept-language');
      locale = (acceptLanguageHeader && acceptLanguage.get(acceptLanguageHeader)) as AppLocale;
      
      // Fall back to default locale if no match
      if (!locale || !locales.includes(locale)) {
        locale = 'fa' as AppLocale; // Default to Persian for this application
      }
    }

    // Redirect to the locale-prefixed URL
    const redirectUrl = new URL(`/${locale}${pathname === '/' ? '' : pathname}`, request.url);
    
    // Preserve query parameters
    request.nextUrl.searchParams.forEach((value, key) => {
      redirectUrl.searchParams.set(key, value);
    });
    
    // Create response with redirect
    const response = NextResponse.redirect(redirectUrl);
    
    // Set the locale cookie
    response.cookies.set(LANGUAGE_COOKIE, locale, {
      maxAge: COOKIE_MAX_AGE,
      path: '/',
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    });
    
    return response;
  }

  // Extract locale from URL
  const locale = pathname.split('/')[1] as AppLocale;
  
  // Generate response
  const response = NextResponse.next();
  
  // Set the locale cookie
  response.cookies.set(LANGUAGE_COOKIE, locale, {
    maxAge: COOKIE_MAX_AGE,
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
  
  // Add Content-Language header
  response.headers.set('Content-Language', locale);
  
  return response;
}

// Configure the middleware to match all routes
export const config = {
  matcher: ['/((?!api/|_next/|_vercel|.*\\..*).*)'],
}; 