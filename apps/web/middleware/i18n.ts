import { NextRequest, NextResponse } from 'next/server';
import { locales, Locale } from '../i18n/config';
// @ts-ignore - We know the module exists because we installed it
import Negotiator from 'negotiator';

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
  const matchedLocale = languages.find((lang: string) => locales.includes(lang as Locale));
  return matchedLocale ? (matchedLocale as Locale) : defaultLocale;
}

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  
  // Skip middleware for api routes, public files, static assets, etc.
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/static') ||
    pathname.includes('.') ||
    pathname.startsWith('/favicon.ico')
  ) {
    return NextResponse.next();
  }

  // Check if pathname already has a locale
  const pathnameHasLocale = locales.some(
    locale => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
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
      `/${locale}${pathname.startsWith('/') ? pathname : `/${pathname}`}${
        request.nextUrl.search
      }`,
      request.url
    )
  );
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}; 