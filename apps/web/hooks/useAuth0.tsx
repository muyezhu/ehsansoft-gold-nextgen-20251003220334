'use client';

import { useUser, UserProfile, UserContext } from '@auth0/nextjs-auth0/client';
import { useRouter } from 'next/navigation';
import { useCallback, useState, useEffect } from 'react';
import { AUTH0_NAMESPACE } from '@/lib/auth/auth0-utils';

// Extended user profile with custom claims
export interface ExtendedUserProfile extends UserProfile {
  email_verified?: boolean;
  [key: string]: any; // For custom claims
}

// Define types for login and logout options
export interface RedirectLoginOptions {
  returnTo?: string;
  authParams?: Record<string, string>;
}

export interface LogoutOptions {
  returnTo?: string;
  federated?: boolean;
}

/**
 * Enhanced Auth0 hook that provides authentication functionality with secure cookies
 * and comprehensive permission checking
 */
export function useAuth0() {
  const { user, error, isLoading } = useUser() as UserContext<ExtendedUserProfile>;
  const router = useRouter();
  const [sessionChecked, setSessionChecked] = useState(false);
  
  // Check session on initial load
  useEffect(() => {
    if (!isLoading) {
      setSessionChecked(true);
    }
  }, [isLoading]);

  // Login function with support for return URL and additional parameters
  const login = useCallback(async (options?: RedirectLoginOptions) => {
    try {
      // Build query parameters
      const queryParams = new URLSearchParams();
      
      if (options?.returnTo) {
        queryParams.append('returnTo', options.returnTo);
      }
      
      if (options?.authParams) {
        Object.entries(options.authParams).forEach(([key, value]) => {
          queryParams.append(key, value);
        });
      }
      
      const queryString = queryParams.toString();
      const redirectUrl = `/api/auth/login${queryString ? `?${queryString}` : ''}`;
      
      router.push(redirectUrl);
    } catch (error) {
      console.error('Login error:', error);
    }
  }, [router]);

  // Convenience method for login with return URL
  const loginWithReturnTo = useCallback((returnTo: string) => {
    return login({ returnTo });
  }, [login]);

  // Logout function with options
  const logout = useCallback(async (options?: LogoutOptions) => {
    try {
      // Build query parameters
      const queryParams = new URLSearchParams();
      
      if (options?.returnTo) {
        queryParams.append('returnTo', options.returnTo);
      }
      
      if (options?.federated) {
        queryParams.append('federated', 'true');
      }
      
      const queryString = queryParams.toString();
      const redirectUrl = `/api/auth/logout${queryString ? `?${queryString}` : ''}`;
      
      router.push(redirectUrl);
    } catch (error) {
      console.error('Logout error:', error);
    }
  }, [router]);

  // Check if user has a specific role
  const hasRole = useCallback((role: string): boolean => {
    if (!user) return false;
    
    // Check for Auth0 namespaced roles
    const namespacedRoles = user[`${AUTH0_NAMESPACE}/roles`];
    if (Array.isArray(namespacedRoles) && namespacedRoles.includes(role)) {
      return true;
    }
    
    // Check regular roles claim if available
    if (user.roles && Array.isArray(user.roles) && user.roles.includes(role)) {
      return true;
    }
    
    // Check app_metadata for roles
    if (user.app_metadata?.roles && Array.isArray(user.app_metadata.roles)) {
      return user.app_metadata.roles.includes(role);
    }
    
    return false;
  }, [user]);

  // Check if user has a specific permission
  const hasPermission = useCallback((permission: string): boolean => {
    if (!user) return false;
    
    // Check for Auth0 namespaced permissions
    const namespacedPermissions = user[`${AUTH0_NAMESPACE}/permissions`];
    if (Array.isArray(namespacedPermissions) && namespacedPermissions.includes(permission)) {
      return true;
    }
    
    // Check regular permissions claim if available
    if (user.permissions && Array.isArray(user.permissions) && user.permissions.includes(permission)) {
      return true;
    }
    
    // Check app_metadata for permissions
    if (user.app_metadata?.permissions && Array.isArray(user.app_metadata.permissions)) {
      return user.app_metadata.permissions.includes(permission);
    }
    
    return false;
  }, [user]);

  // Check if user has admin role
  const isAdmin = useCallback((): boolean => {
    return hasRole('admin') || 
           hasPermission('manage:users') || 
           hasPermission('read:admin-panel') ||
           (user?.app_metadata?.is_admin === true);
  }, [hasRole, hasPermission, user]);

  // Check if user email is verified
  const isVerified = useCallback((): boolean => {
    return user?.email_verified === true;
  }, [user]);

  // Determine if 2FA is enabled for the user
  const has2FAEnabled = useCallback((): boolean => {
    if (!user) return false;
    return user.app_metadata?.mfa_enabled === true || 
           user[`${AUTH0_NAMESPACE}/mfa_enabled`] === true;
  }, [user]);

  // Get access token (no direct token exposure - delegated to backend)
  const getAccessTokenSilently = useCallback(async (): Promise<string> => {
    try {
      // Using the backend endpoint to refresh/provide tokens
      const response = await fetch('/api/auth/token');
      if (!response.ok) {
        throw new Error('Failed to get access token');
      }
      
      const data = await response.json();
      return data.accessToken;
    } catch (error) {
      console.error('Token error:', error);
      throw error;
    }
  }, []);

  return {
    user,
    isAuthenticated: !!user,
    isLoading: isLoading || !sessionChecked,
    error,
    login,
    loginWithReturnTo,
    logout,
    isAdmin,
    isVerified,
    has2FAEnabled,
    hasRole,
    hasPermission,
    getAccessTokenSilently
  };
}

export default useAuth0; 