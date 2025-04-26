import { useAuth0 as useAuth0Original, type Auth0ContextInterface, type LogoutOptions, type RedirectLoginOptions } from '@auth0/auth0-react';
import { hasPermission, hasRole, isAdmin } from '@/lib/auth0';

/**
 * Enhanced Auth0 hook with additional helper functions
 */
export function useAuth0(): Auth0ContextInterface<{
  name?: string;
  email?: string;
  picture?: string;
  sub?: string;
  email_verified?: boolean;
  updated_at?: string;
  [key: string]: any;
}> {
  const auth0 = useAuth0Original();
  
  return {
    ...auth0,
    /**
     * Check if user has a specific permission
     * @param permission The permission to check
     */
    hasPermission: (permission: string): boolean => {
      return hasPermission(auth0.user, permission);
    },
    
    /**
     * Check if user has a specific role
     * @param role The role to check
     */
    hasRole: (role: string): boolean => {
      return hasRole(auth0.user, role);
    },
    
    /**
     * Check if user is an admin
     */
    isAdmin: (): boolean => {
      return isAdmin(auth0.user);
    },
    
    /**
     * Login with redirect and state to return to current page
     * @param options Additional login options
     */
    loginWithReturnTo: (options?: any) => {
      auth0.loginWithRedirect({
        ...options,
        appState: {
          ...options?.appState,
          returnTo: window.location.pathname,
        },
      });
    },
  };
}

// Export Auth0 types for convenience
export type { LogoutOptions, RedirectLoginOptions }; 