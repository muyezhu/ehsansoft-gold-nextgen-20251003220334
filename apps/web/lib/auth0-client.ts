import { Auth0Client } from "@auth0/nextjs-auth0/server";
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Create Auth0 client for Edge runtime
export const auth0Client = new Auth0Client();

export const auth0 = {
  // Middleware function to handle authentication
  middleware: async (request: NextRequest) => {
    return await auth0Client.middleware(request);
  },
  
  // Get the current session
  getSession: async (req?: NextRequest) => {
    if (req) {
      return await auth0Client.getSession(req);
    }
    return await auth0Client.getSession();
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