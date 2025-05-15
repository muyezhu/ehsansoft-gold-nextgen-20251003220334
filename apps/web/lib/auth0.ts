import { Auth0Provider, Auth0ProviderOptions } from '@auth0/auth0-react';
import { AppState } from '@auth0/auth0-react';
import { Auth0Client } from "@auth0/nextjs-auth0/server"
import { getSession } from '@/lib/auth';

// Auth0 configuration options
export const auth0Config: Auth0ProviderOptions = {
  domain: process.env.NEXT_PUBLIC_AUTH0_DOMAIN || 'your-domain.auth0.com',
  clientId: process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID || 'your-client-id',
  authorizationParams: {
    redirect_uri: typeof window !== 'undefined' 
      ? window.location.origin
      : process.env.NEXT_PUBLIC_AUTH0_REDIRECT_URI || 'http://localhost:3000',
    // Audience for API access
    audience: process.env.NEXT_PUBLIC_AUTH0_AUDIENCE,
    // Request these scopes
    scope: 'openid profile email read:orders write:orders read:wallet write:wallet'
  },
  // Enable PKCE for enhanced security
  useRefreshTokens: true,
  cacheLocation: 'localstorage'
};

/**
 * Get the Auth0 access token for API requests
 * @returns The access token or null if not available
 */
export async function getToken(): Promise<string | null> {
  try {
    const session = await getSession();
    return session?.accessToken || null;
  } catch (error) {
    console.error('Error getting access token:', error);
    return null;
  }
}

/**
 * Handle the redirect callback after authentication
 * @param appState The application state preserved during login
 */
export const handleRedirectCallback = (appState?: AppState) => {
  // Redirect to the intended route or homepage
  if (appState?.returnTo) {
    window.location.replace(appState.returnTo);
  } else {
    window.location.replace(window.location.origin);
  }
};

/**
 * Utility function to determine if a user has required permission
 * @param user The Auth0 user
 * @param permission The permission to check for
 */
export const hasPermission = (
  user: any,
  permission: string
): boolean => {
  // Return false if user or permissions not available
  if (!user || !user.permissions) return false;
  
  // Check if the user has the specific permission
  return user.permissions.includes(permission);
};

/**
 * Utility function to determine if a user has a required role
 * @param user The Auth0 user
 * @param role The role to check for
 */
export const hasRole = (
  user: any,
  role: string
): boolean => {
  if (!user) return false;
  
  const roles = user[`${process.env.NEXT_PUBLIC_AUTH0_NAMESPACE}/roles`] || [];
  
  return roles.includes(role);
};

/**
 * Utility function to check if the user is an admin
 * @param user The Auth0 user
 */
export const isAdmin = (user: any): boolean => {
  return hasRole(user, 'admin');
};

export const auth0 = new Auth0Client() 