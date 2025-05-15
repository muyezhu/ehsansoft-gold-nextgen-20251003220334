import { useSession } from 'next-auth/react';
import { useState, useEffect, useCallback } from 'react';

interface UsePermissionsReturn {
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
  hasAllPermissions: (permissions: string[]) => boolean;
  userPermissions: string[];
  isLoading: boolean;
  error: string | null;
}

/**
 * A hook to check if the current user has specific permissions.
 * 
 * @returns Object with permission checking functions and user's permissions
 */
export function usePermissions(): UsePermissionsReturn {
  const { data: session, status } = useSession();
  const [userPermissions, setUserPermissions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPermissions = async () => {
      if (status === 'loading') return;
      
      if (!session) {
        setUserPermissions([]);
        setIsLoading(false);
        return;
      }
      
      try {
        setIsLoading(true);
        const response = await fetch('/api/auth/permissions');
        
        if (!response.ok) {
          throw new Error('Failed to fetch permissions');
        }
        
        const data = await response.json();
        setUserPermissions(data.permissions || []);
      } catch (err) {
        console.error('Error fetching permissions:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchPermissions();
  }, [session, status]);
  
  const hasPermission = useCallback((permission: string): boolean => {
    // If user is admin (has admin role), grant all permissions
    if (session?.user?.role === 'ADMIN') {
      return true;
    }
    
    return userPermissions.includes(permission);
  }, [session, userPermissions]);
  
  const hasAnyPermission = useCallback((permissions: string[]): boolean => {
    // If user is admin (has admin role), grant all permissions
    if (session?.user?.role === 'ADMIN') {
      return true;
    }
    
    return permissions.some(permission => userPermissions.includes(permission));
  }, [session, userPermissions]);
  
  const hasAllPermissions = useCallback((permissions: string[]): boolean => {
    // If user is admin (has admin role), grant all permissions
    if (session?.user?.role === 'ADMIN') {
      return true;
    }
    
    return permissions.every(permission => userPermissions.includes(permission));
  }, [session, userPermissions]);
  
  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    userPermissions,
    isLoading,
    error
  };
}

export default usePermissions; 