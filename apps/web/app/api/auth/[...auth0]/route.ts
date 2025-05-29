import { NextRequest, NextResponse } from 'next/server';
import { handleAuth } from '@auth0/nextjs-auth0';

// Create a handler for all Auth0 routes
export const GET = handleAuth({
  // Configure the Auth0 handlers for login, logout, callback etc.
  login: {
    returnTo: '/dashboard',
    authorizationParams: {
      // Request these scopes to get refresh tokens and profile
      scope: 'openid profile email offline_access',
    },
  },
  // Add custom cookie configuration
  cookies: {
    // Set secure cookies that can't be accessed by JavaScript
    isHttpOnly: true,
    // Only use HTTPS in production
    isSecure: process.env.NODE_ENV === 'production',
    // Prevent CSRF attacks
    sameSite: 'lax',
  },
}); 