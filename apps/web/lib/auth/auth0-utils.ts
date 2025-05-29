import { getSession, withApiAuthRequired, withPageAuthRequired } from '@auth0/nextjs-auth0';
import { NextApiRequest, NextApiResponse } from 'next';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Auth0 Utilities
 * 
 * This file contains constants and helper functions for Auth0 integration.
 */

/**
 * Auth0 configuration constants
 */
export const AUTH0_NAMESPACE = process.env.NEXT_PUBLIC_AUTH0_NAMESPACE || 'https://melligold.com';
export const AUTH0_AUDIENCE = process.env.NEXT_PUBLIC_AUTH0_AUDIENCE || 'https://api.melligold.com';
export const AUTH0_SCOPE = 'openid profile email offline_access read:orders write:orders read:wallet write:wallet';

// Common Auth0 roles in the application
export const AUTH0_ROLES = {
  ADMIN: 'admin',
  USER: 'user',
  MANAGER: 'manager',
  SUPPORT: 'support',
};

// Common Auth0 permissions in the application
export const AUTH0_PERMISSIONS = {
  // User management
  READ_USERS: 'read:users',
  CREATE_USERS: 'create:users',
  UPDATE_USERS: 'update:users',
  DELETE_USERS: 'delete:users',
  
  // Admin panel
  READ_ADMIN_PANEL: 'read:admin-panel',
  
  // Wallet operations
  READ_WALLET: 'read:wallet',
  WRITE_WALLET: 'write:wallet',
  
  // Order operations
  READ_ORDERS: 'read:orders',
  WRITE_ORDERS: 'write:orders',
  
  // Settings
  MANAGE_SETTINGS: 'manage:settings',
};

/**
 * Type for Auth0 user with roles and permissions
 */
export interface Auth0User {
  sub: string;
  name?: string;
  nickname?: string;
  picture?: string;
  email?: string;
  email_verified?: boolean;
  updated_at?: string;
  [key: string]: any;
}

/**
 * Check if a user has a specific role
 */
export const hasRole = (user: Auth0User | null | undefined, role: string): boolean => {
  if (!user) return false;
  
  // Check namespaced roles first (recommended approach)
  const namespacedRoles = user[`${AUTH0_NAMESPACE}/roles`];
  if (Array.isArray(namespacedRoles) && namespacedRoles.includes(role)) {
    return true;
  }
  
  // Fall back to regular roles if available
  const roles = user.roles;
  if (Array.isArray(roles) && roles.includes(role)) {
    return true;
  }
  
  return false;
};

/**
 * Check if a user has a specific permission
 */
export const hasPermission = (user: Auth0User | null | undefined, permission: string): boolean => {
  if (!user) return false;
  
  // Check namespaced permissions first (recommended approach)
  const namespacedPermissions = user[`${AUTH0_NAMESPACE}/permissions`];
  if (Array.isArray(namespacedPermissions) && namespacedPermissions.includes(permission)) {
    return true;
  }
  
  // Fall back to regular permissions if available
  const permissions = user.permissions;
  if (Array.isArray(permissions) && permissions.includes(permission)) {
    return true;
  }
  
  return false;
};

/**
 * Check if a user is an admin
 */
export const isAdmin = (user: Auth0User | null | undefined): boolean => {
  if (!user) return false;
  
  // Check admin role
  if (hasRole(user, 'admin')) {
    return true;
  }
  
  // Check admin permissions
  const adminPermissions = ['manage:users', 'read:admin-panel', 'manage:settings'];
  return adminPermissions.some(permission => hasPermission(user, permission));
};

/**
 * Check if a user's email is verified
 */
export const isEmailVerified = (user: Auth0User | null | undefined): boolean => {
  return user?.email_verified === true;
};

/**
 * Get user and token from API request
 */
export const getAuthFromRequest = async (req: NextApiRequest, res: NextApiResponse) => {
  try {
    const session = await getSession(req, res);
    if (!session || !session.user) {
      return { user: null, accessToken: null };
    }
    
    return {
      user: session.user as Auth0User,
      accessToken: session.accessToken || null
    };
  } catch (error) {
    console.error('Error getting auth from request:', error);
    return { user: null, accessToken: null };
  }
};

/**
 * API middleware to require admin role
 */
export const withAdminAuth = (handler: any) => {
  return withApiAuthRequired(async (req: NextApiRequest, res: NextApiResponse) => {
    const { user } = await getAuthFromRequest(req, res);
    
    if (!isAdmin(user)) {
      return res.status(403).json({ 
        error: 'Forbidden',
        message: 'Admin access required'
      });
    }
    
    return handler(req, res);
  });
};

/**
 * API middleware to require verified email
 */
export const withVerifiedEmail = (handler: any) => {
  return withApiAuthRequired(async (req: NextApiRequest, res: NextApiResponse) => {
    const { user } = await getAuthFromRequest(req, res);
    
    if (!isEmailVerified(user)) {
      return res.status(403).json({ 
        error: 'Forbidden',
        message: 'Email verification required'
      });
    }
    
    return handler(req, res);
  });
};

/**
 * Add auth info to API response for client use
 */
export const addAuthInfoToResponse = async (req: NextRequest): Promise<NextResponse> => {
  try {
    const response = NextResponse.next();
    const session = await getSession(req as any, response as any);
    
    if (session?.user) {
      const user = session.user as Auth0User;
      
      // Add user role info to response headers for frontend use
      // Be careful not to expose sensitive information
      response.headers.set('X-User-Is-Admin', isAdmin(user) ? 'true' : 'false');
      response.headers.set('X-User-Email-Verified', isEmailVerified(user) ? 'true' : 'false');
    }
    
    return response;
  } catch (error) {
    console.error('Error adding auth info to response:', error);
    return NextResponse.next();
  }
};

/**
 * Helper function to check if a user has the required roles
 * @param user The user object from Auth0
 * @param requiredRoles Array of roles to check
 * @param requireAll If true, user must have all roles. If false, any role is sufficient.
 */
export function checkUserRoles(
  user: any,
  requiredRoles: string[],
  requireAll: boolean = false
): boolean {
  if (!user) return false;
  
  // Get roles from different possible locations
  const namespacedRoles = user[`${AUTH0_NAMESPACE}/roles`] || [];
  const directRoles = user.roles || [];
  const metadataRoles = user.app_metadata?.roles || [];
  
  // Combine all roles
  const userRoles = [
    ...(Array.isArray(namespacedRoles) ? namespacedRoles : []),
    ...(Array.isArray(directRoles) ? directRoles : []),
    ...(Array.isArray(metadataRoles) ? metadataRoles : [])
  ];
  
  if (requireAll) {
    return requiredRoles.every(role => userRoles.includes(role));
  } else {
    return requiredRoles.some(role => userRoles.includes(role));
  }
}

/**
 * Helper function to check if a user has the required permissions
 * @param user The user object from Auth0
 * @param requiredPermissions Array of permissions to check
 * @param requireAll If true, user must have all permissions. If false, any permission is sufficient.
 */
export function checkUserPermissions(
  user: any,
  requiredPermissions: string[],
  requireAll: boolean = false
): boolean {
  if (!user) return false;
  
  // Get permissions from different possible locations
  const namespacedPermissions = user[`${AUTH0_NAMESPACE}/permissions`] || [];
  const directPermissions = user.permissions || [];
  const metadataPermissions = user.app_metadata?.permissions || [];
  
  // Combine all permissions
  const userPermissions = [
    ...(Array.isArray(namespacedPermissions) ? namespacedPermissions : []),
    ...(Array.isArray(directPermissions) ? directPermissions : []),
    ...(Array.isArray(metadataPermissions) ? metadataPermissions : [])
  ];
  
  if (requireAll) {
    return requiredPermissions.every(permission => userPermissions.includes(permission));
  } else {
    return requiredPermissions.some(permission => userPermissions.includes(permission));
  }
}

/**
 * Helper function to create Auth0 redirect URL
 * @param path The base path (e.g., '/api/auth/login')
 * @param params Query parameters to add
 */
export function createAuthRedirectUrl(
  path: string,
  params: Record<string, string> = {}
): string {
  const queryParams = new URLSearchParams();
  
  Object.entries(params).forEach(([key, value]) => {
    queryParams.append(key, value);
  });
  
  const queryString = queryParams.toString();
  return `${path}${queryString ? `?${queryString}` : ''}`;
} 