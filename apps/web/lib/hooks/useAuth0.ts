import { useUser as useAuth0User } from '@auth0/nextjs-auth0/client';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';

export function useAuth0() {
  const { user, error, isLoading } = useAuth0User();
  const router = useRouter();

  // Login function redirects to Auth0 login endpoint
  const login = useCallback(async (returnTo?: string) => {
    try {
      // Redirect to Auth0 login page with an optional returnTo parameter
      const returnPath = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : '';
      router.push(`/api/auth/auth0?action=login${returnPath}`);
    } catch (error) {
      console.error('Login error:', error);
    }
  }, [router]);

  // Logout function calls Auth0 logout endpoint
  const logout = useCallback(async (returnTo?: string) => {
    try {
      // Redirect to Auth0 logout endpoint with an optional returnTo parameter
      const returnPath = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : '';
      router.push(`/api/auth/auth0?action=logout${returnPath}`);
    } catch (error) {
      console.error('Logout error:', error);
    }
  }, [router]);

  // Check if user has admin role
  const isAdmin = useCallback(() => {
    if (!user) return false;
    
    // Check for Auth0 namespaced claims (secure approach)
    const namespace = process.env.NEXT_PUBLIC_AUTH0_NAMESPACE || 'https://melligold.com';
    
    if (user[`${namespace}/roles`] && 
        Array.isArray(user[`${namespace}/roles`]) && 
        user[`${namespace}/roles`].includes('admin')) {
      return true;
    }
    
    // Check for permissions that imply admin access
    if (user[`${namespace}/permissions`] && Array.isArray(user[`${namespace}/permissions`])) {
      const adminPermissions = ['manage:users', 'read:admin-panel', 'manage:settings'];
      return adminPermissions.some(p => user[`${namespace}/permissions`].includes(p));
    }
    
    // Check regular roles claim (fallback)
    if (user.roles && Array.isArray(user.roles) && user.roles.includes('admin')) {
      return true;
    }
    
    // Check app_metadata (Auth0 convention for server-controlled metadata)
    if (user.app_metadata && user.app_metadata.is_admin === true) {
      return true;
    }
    
    return false;
  }, [user]);

  // Check if user email is verified
  const isVerified = useCallback(() => {
    return user?.email_verified === true;
  }, [user]);

  return {
    user,
    isAuthenticated: !!user,
    isLoading,
    error,
    login,
    logout,
    isAdmin,
    isVerified
  };
} 