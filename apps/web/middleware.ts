import { auth0 } from './src/lib/auth0';
import { NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  return await auth0.middleware(request);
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