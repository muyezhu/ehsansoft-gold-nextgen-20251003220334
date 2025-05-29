"use client";

import { useAuth0 } from './useAuth0';

/**
 * Unified Auth hook that wraps useAuth0
 * This is a compatibility layer to provide a consistent interface
 * across the application while migrating from localStorage-based auth to Auth0.
 */
export function useAuth() {
  const auth0 = useAuth0();

  // Map the Auth0 user to the format expected by existing components
  const mapUserToFormat = () => {
    if (!auth0.user) return null;
    
    return {
      id: auth0.user.sub,
      name: auth0.user.name,
      email: auth0.user.email,
      email_verified: auth0.user.email_verified,
      picture: auth0.user.picture,
      isAdmin: auth0.isAdmin(),
      // Add any other properties needed by components
    };
  };

  // Login function compatible with existing API
  const login = async () => {
    await auth0.loginWithReturnTo();
    return true;
  };

  // Logout function compatible with existing API
  const logout = async () => {
    await auth0.logout({
      logoutParams: {
        returnTo: window.location.origin
      }
    });
    return true;
  };

  // Register function - redirects to Auth0 signup
  const register = async () => {
    await auth0.loginWithRedirect({
      authorizationParams: {
        screen_hint: 'signup'
      }
    });
    return true;
  };

  // Get authentication token - uses Auth0 access token instead of localStorage
  const getToken = async (): Promise<string> => {
    try {
      return await auth0.getAccessTokenSilently();
    } catch (error) {
      console.error('Error getting access token:', error);
      return '';
    }
  };

  // Check authentication status - uses Auth0 authentication state
  const checkAuthStatus = async () => {
    // Auth0 handles this automatically
    return auth0.isAuthenticated;
  };

  return {
    user: mapUserToFormat(),
    isLoading: auth0.isLoading,
    error: auth0.error?.message || null,
    login,
    logout,
    register,
    getToken,
    checkAuthStatus
  };
} 