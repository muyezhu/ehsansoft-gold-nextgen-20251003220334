import { getSession, handleAuth, handleCallback, handleLogin, handleLogout } from "@auth0/nextjs-auth0";
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Auth0 client for edge runtime
export const auth0 = {
  // Get the current session
  getSession: async (req?: NextRequest) => {
    if (req) {
      return await getSession(req);
    }
    return await getSession();
  },
  
  // Auth handlers for API routes
  handlers: {
    login: handleLogin,
    logout: handleLogout,
    callback: handleCallback,
    auth: handleAuth
  },
  
  // Configuration values (for reference)
  config: {
    baseURL: process.env.AUTH0_BASE_URL || 'http://localhost:3000',
    issuerBaseURL: process.env.AUTH0_ISSUER_BASE_URL || `https://${process.env.NEXT_PUBLIC_AUTH0_DOMAIN}`,
    clientID: process.env.AUTH0_CLIENT_ID || process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID || '',
    routes: {
      callback: '/api/auth/callback',
      login: '/api/auth/login',
      logout: '/api/auth/logout'
    }
  }
};