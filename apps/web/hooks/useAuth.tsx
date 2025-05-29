'use client';

import { useAuth0 } from '@/hooks/useAuth0';

/**
 * This is a wrapper around useAuth0 to maintain backward compatibility
 * with existing code that uses useAuth. It delegates all functionality
 * to the secure Auth0 implementation that uses HttpOnly cookies
 * instead of localStorage.
 */
export function useAuth() {
  const auth0 = useAuth0();
  
  return {
    isAuthenticated: auth0.isAuthenticated,
    isLoading: auth0.isLoading,
    user: auth0.user,
    // Map our Auth0 login/logout functions to the interface expected by legacy code
    login: auth0.loginWithReturnTo,
    logout: () => auth0.logout({ logoutParams: { returnTo: window.location.origin } }),
    // Add any other properties that might be expected by existing code
    token: null, // We don't expose tokens directly anymore for security
    handleAuthCallback: async () => {
      console.warn('handleAuthCallback is deprecated - Auth0 handles callbacks internally');
    },
    // Add the extended auth0 functionality 
    hasPermission: auth0.hasPermission,
    hasRole: auth0.hasRole,
    isAdmin: auth0.isAdmin
  };
}

// Export all Auth0 types and hooks for convenience
export { useAuth0 } from '@/hooks/useAuth0';
export type { LogoutOptions, RedirectLoginOptions } from '@/hooks/useAuth0'; 