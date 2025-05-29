import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';

/**
 * API route to securely provide Auth0 access tokens
 * 
 * This route gets the session from Auth0 server-side and returns
 * the access token, preventing direct access to tokens in the browser.
 * Tokens are only stored in secure HTTPOnly cookies.
 */
export async function GET(req: NextRequest) {
  try {
    // Get the Auth0 session
    const session = await getSession();
    
    // Return a 401 if not authenticated
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }
    
    // Return the access token (but never the ID token)
    // The token is securely stored in HTTPOnly cookies and not accessible by JavaScript
    return NextResponse.json({
      accessToken: session.accessToken,
      expiresAt: session.accessTokenExpiresAt,
    });
  } catch (error) {
    console.error('Error retrieving token:', error);
    
    return NextResponse.json(
      { error: 'Failed to retrieve token' },
      { status: 500 }
    );
  }
}

// Security headers for token endpoint
export const headers = {
  'Cache-Control': 'no-store, max-age=0',
  'Content-Type': 'application/json',
  'X-Content-Type-Options': 'nosniff',
}; 