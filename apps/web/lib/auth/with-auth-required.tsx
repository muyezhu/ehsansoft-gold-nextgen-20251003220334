'use client';

import { useRouter } from 'next/navigation';
import { useAuth0 } from '@/hooks/useAuth0';
import { ReactNode, useEffect } from 'react';
import { AUTH0_ROLES, AUTH0_PERMISSIONS } from './auth0-utils';

// Props for the withAuthRequired HOC
interface AuthRequiredOptions {
  // Redirect path for unauthenticated users
  loginRedirectPath?: string;
  // Required roles (any of these)
  requiredRoles?: string[];
  // Required permissions (any of these)
  requiredPermissions?: string[];
  // Whether to require all roles/permissions instead of any
  requireAll?: boolean;
  // Function to determine if access is allowed (for custom logic)
  onAccessCheck?: (user: any) => boolean;
}

/**
 * Higher-order component that protects routes requiring authentication
 * 
 * This HOC checks if the user is authenticated and has the required roles/permissions.
 * If not, it redirects to the login page or unauthorized page.
 * 
 * @example
 * const ProtectedPage = withAuthRequired(MyPage, {
 *   requiredRoles: [AUTH0_ROLES.ADMIN],
 * });
 */
export function withAuthRequired<P extends object>(
  Component: React.ComponentType<P>,
  options: AuthRequiredOptions = {}
) {
  // Set default options
  const {
    loginRedirectPath = '/api/auth/login',
    requiredRoles = [],
    requiredPermissions = [],
    requireAll = false,
    onAccessCheck,
  } = options;

  // Create a new component that wraps the provided component
  function AuthRequiredComponent(props: P & { children?: ReactNode }) {
    const router = useRouter();
    const { isAuthenticated, isLoading, user, hasRole, hasPermission } = useAuth0();

    useEffect(() => {
      // Wait until auth state is loaded
      if (isLoading) return;
      
      // If not authenticated, redirect to login
      if (!isAuthenticated) {
        const currentPath = window.location.pathname;
        const redirectUrl = `${loginRedirectPath}?returnTo=${encodeURIComponent(currentPath)}`;
        router.replace(redirectUrl);
        return;
      }

      // Check roles if specified
      if (requiredRoles.length > 0) {
        const hasRequiredRoles = requireAll
          ? requiredRoles.every(role => hasRole(role))
          : requiredRoles.some(role => hasRole(role));
          
        if (!hasRequiredRoles) {
          router.replace('/unauthorized');
          return;
        }
      }

      // Check permissions if specified
      if (requiredPermissions.length > 0) {
        const hasRequiredPermissions = requireAll
          ? requiredPermissions.every(permission => hasPermission(permission))
          : requiredPermissions.some(permission => hasPermission(permission));
          
        if (!hasRequiredPermissions) {
          router.replace('/unauthorized');
          return;
        }
      }

      // Call custom access check function if provided
      if (onAccessCheck && !onAccessCheck(user)) {
        router.replace('/unauthorized');
        return;
      }
    }, [isLoading, isAuthenticated, router, user, hasRole, hasPermission]);

    // Show loading state while checking auth
    if (isLoading || !isAuthenticated) {
      return (
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      );
    }

    // Render the protected component
    return <Component {...props} />;
  }

  // Update the display name for better debugging
  const displayName = Component.displayName || Component.name || 'Component';
  AuthRequiredComponent.displayName = `withAuthRequired(${displayName})`;

  return AuthRequiredComponent;
}

/**
 * HOC specifically for admin routes
 */
export function withAdminRequired<P extends object>(
  Component: React.ComponentType<P>
) {
  return withAuthRequired(Component, {
    requiredRoles: [AUTH0_ROLES.ADMIN],
    requiredPermissions: [AUTH0_PERMISSIONS.READ_ADMIN_PANEL],
    requireAll: false,
  });
} 