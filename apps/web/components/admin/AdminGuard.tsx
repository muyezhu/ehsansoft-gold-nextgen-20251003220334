'use client';

import { ReactNode, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth0 } from '@/hooks/useAuth0';
import { Loader2, ShieldAlert } from 'lucide-react';

interface AdminGuardProps {
  children: ReactNode;
  requiredPermissions?: string[];
}

/**
 * AdminGuard component specifically for protecting admin routes
 * Provides an additional layer of security beyond the middleware
 */
export function AdminGuard({
  children,
  requiredPermissions = [],
}: AdminGuardProps) {
  const { isLoading, isAuthenticated, user, hasPermission, isAdmin } = useAuth0();
  const router = useRouter();

  useEffect(() => {
    // Skip if still loading
    if (isLoading) return;

    // If not authenticated, redirect to login
    if (!isAuthenticated) {
      router.replace('/auth/login');
      return;
    }

    // Explicitly check if user is admin
    if (!isAdmin()) {
      console.error('Access denied: User does not have admin privileges');
      router.replace('/unauthorized');
      return;
    }

    // If specific permissions are required, check if user has them
    if (
      requiredPermissions.length > 0 &&
      !requiredPermissions.every((permission) => hasPermission(permission))
    ) {
      console.error('Access denied: User does not have required permissions');
      router.replace('/unauthorized');
      return;
    }
  }, [
    isLoading,
    isAuthenticated,
    user,
    requiredPermissions,
    router,
    hasPermission,
    isAdmin,
  ]);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // If not authenticated, admin, or doesn't have required permissions,
  // the useEffect will handle redirection, so render nothing
  if (!isAuthenticated || !isAdmin() || 
      (requiredPermissions.length > 0 && 
       !requiredPermissions.every(perm => hasPermission(perm)))) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-gray-100">
        <ShieldAlert className="h-16 w-16 text-red-500" />
        <h1 className="text-2xl font-bold text-gray-800">Access Denied</h1>
        <p className="text-gray-600">You don't have permission to access this area.</p>
        <button 
          onClick={() => router.replace('/dashboard')}
          className="mt-4 rounded-md bg-primary px-4 py-2 text-white hover:bg-primary/90"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  return <>{children}</>;
} 