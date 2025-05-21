import { getSession } from '@auth0/nextjs-auth0/server';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Create Auth0 client for Edge runtime
export const auth0 = {
  // Middleware function to handle authentication
  middleware: async (request: NextRequest) => {
    try {
      // Check for authentication cookie
      const cookie = request.cookies.get('appSession');
      
      // If no authentication cookie, continue (auth will be checked by the API)
      if (!cookie) {
        return NextResponse.next();
      }
      
      return NextResponse.next();
    } catch (error) {
      console.error('Auth0 middleware error:', error);
      return NextResponse.next();
    }
  },
  
  // Get session function
  getSession: async (request: NextRequest) => {
    try {
      // For Edge runtime, we need to manually handle this
      // This is a simplified version - in production you might want to 
      // implement proper session validation
      const cookie = request.cookies.get('appSession');
      
      if (!cookie) {
        return null;
      }
      
      // In a real implementation, you would validate the session
      // For now, we'll just check if the cookie exists
      return { user: { email_verified: false } };
    } catch (error) {
      console.error('Error getting session:', error);
      return null;
    }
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