import { NextRequest } from 'next/server';
import { handleAuth, handleLogin } from '@auth0/nextjs-auth0';

export async function GET(req: NextRequest) {
  try {
    return await handleLogin(req, {
      authorizationParams: {
        // Request these scopes to get refresh tokens and profile
        scope: 'openid profile email offline_access',
      },
      returnTo: req.nextUrl.searchParams.get('returnTo') || '/dashboard',
      // Store the Auth0 cookies in HttpOnly cookies
      cookieOptions: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return new Response(JSON.stringify({ error: 'Login failed' }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }
} 