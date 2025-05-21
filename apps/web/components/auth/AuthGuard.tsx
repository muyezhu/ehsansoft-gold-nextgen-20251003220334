'use client';

import { ReactNode, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth0 } from '@/hooks/useAuth0';
import { Loader2 } from 'lucide-react';

interface AuthGuardProps {
  children: ReactNode;
  requireAdmin?: boolean;
  requiredPermissions?: string[];
  fallbackUrl?: string;
}

/**
 * AuthGuard component to protect routes from unauthenticated access
 */
export function AuthGuard({
  children,
  requireAdmin = false,
  requiredPermissions = [],
  fallbackUrl = '/login',
}: AuthGuardProps) {
  const { isLoading, isAuthenticated, user, loginWithReturnTo } = useAuth0();
  const router = useRouter();
  const pathname = usePathname();
  const isDevelopment = process.env.NODE_ENV === 'development';

  // In development mode, bypass authentication if Auth0 is not properly configured
  if (isDevelopment && process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID === '') {
    console.log('Development mode: Authentication bypass active for', pathname);
    return <>{children}</>;
  }

  useEffect(() => {
    // Skip if still loading
    if (isLoading) return;

    // If not authenticated, redirect to login
    if (!isAuthenticated) {
      loginWithReturnTo({ appState: { returnTo: pathname } });
      return;
    }

    // If admin access is required, check if user is admin
    if (requireAdmin && !user?.isAdmin) {
      router.replace(fallbackUrl);
      return;
    }

    // If specific permissions are required, check if user has them
    if (
      requiredPermissions.length > 0 &&
      !requiredPermissions.every((permission) =>
        (user?.permissions || []).includes(permission)
      )
    ) {
      router.replace(fallbackUrl);
      return;
    }
  }, [
    isLoading,
    isAuthenticated,
    user,
    requireAdmin,
    requiredPermissions,
    router,
    fallbackUrl,
    pathname,
    loginWithReturnTo,
  ]);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // If not authenticated or doesn't have required permissions,
  // the useEffect will handle redirection, so render nothing
  if (!isAuthenticated || 
      (requireAdmin && !user?.isAdmin) || 
      (requiredPermissions.length > 0 && 
       !requiredPermissions.every(perm => (user?.permissions || []).includes(perm)))) {
    return null;
  }

  return <>{children}</>;
} 