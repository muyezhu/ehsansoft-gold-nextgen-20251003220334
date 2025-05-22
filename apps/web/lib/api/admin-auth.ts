import { NextResponse } from 'next/server';
import { getAdminAccessToken } from '@/lib/auth';
import { cookies } from 'next/headers';

/**
 * Admin authentication middleware for API routes
 * 
 * This function checks if the current user has admin privileges
 * and returns an unauthorized response if not.
 * 
 * @returns Response or null if authenticated
 */
export async function validateAdminAccess(): Promise<Response | null> {
  try {
    // Check admin access token
    const adminToken = await getAdminAccessToken();
    
    if (!adminToken) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 401 }
      );
    }
    
    // If we have a token, check if it's still valid
    // This is a simple check that could be expanded with more validation
    const cookieStore = cookies();
    const tokenExpiry = cookieStore.get('admin_token_expiry');
    
    if (tokenExpiry) {
      const expiryTime = parseInt(tokenExpiry.value, 10);
      if (expiryTime < Date.now()) {
        return NextResponse.json(
          { error: 'Unauthorized - Admin token expired' },
          { status: 401 }
        );
      }
    }
    
    // If all checks pass, return null (indicating authentication succeeded)
    return null;
  } catch (error) {
    console.error('Admin authentication error:', error);
    return NextResponse.json(
      { error: 'Authentication error' },
      { status: 500 }
    );
  }
}

/**
 * Helper function to wrap an API handler with admin authentication
 * 
 * @param handler The API route handler function
 * @returns A new handler function with admin auth check
 */
export function withAdminAuth(handler: Function) {
  return async function(req: Request, ...args: any[]) {
    const authResponse = await validateAdminAccess();
    
    if (authResponse) {
      return authResponse;
    }
    
    return handler(req, ...args);
  };
} 