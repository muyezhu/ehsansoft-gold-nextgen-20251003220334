import { useAuth0 as useAuth0Original, type Auth0ContextInterface, type LogoutOptions, type RedirectLoginOptions, type GetTokenSilentlyOptions } from '@auth0/auth0-react';
import { hasPermission, hasRole, isAdmin } from '@/lib/auth0';

// Define the shape of token response based on Auth0 docs
interface TokenResponse {
  id_token: string;
  access_token: string;
  expires_in: number;
}

// Mock user for development
const MOCK_USER = {
  name: 'Development User',
  email: 'dev@example.com',
  email_verified: true,
  sub: 'auth0|dev123456',
  updated_at: new Date().toISOString(),
  isAdmin: true,
  permissions: ['read:admin', 'write:admin', 'read:orders', 'write:orders'],
  roles: ['admin']
};

// Extend the Auth0 context interface to include our custom functions
interface ExtendedAuth0ContextInterface extends Auth0ContextInterface<{
  name?: string;
  email?: string;
  picture?: string;
  sub?: string;
  email_verified?: boolean;
  updated_at?: string;
  [key: string]: unknown;
}> {
  hasPermission: (permission: string) => boolean;
  hasRole: (role: string) => boolean;
  isAdmin: () => boolean;
  loginWithReturnTo: (options?: Record<string, unknown>) => void;
}

/**
 * Enhanced Auth0 hook with additional helper functions
 */
export function useAuth0(): ExtendedAuth0ContextInterface {
  const auth0 = useAuth0Original();
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  // In development mode without proper Auth0 setup, provide mock authentication
  if (isDevelopment && !auth0.isAuthenticated && !auth0.isLoading) {
    // Create a mock object with the same shape as auth0 but with our mock implementation
    // Use type assertion to avoid TypeScript errors
    const mockAuth0: Partial<ExtendedAuth0ContextInterface> & Record<string, unknown> = {
      ...auth0,
      isAuthenticated: true,
      isLoading: false,
      user: MOCK_USER,
      loginWithRedirect: async () => Promise.resolve(console.log('Mock login called')),
      logout: async () => Promise.resolve(console.log('Mock logout called')),
      getAccessTokenSilently: async () => 'mock-token-for-development',
      getAccessTokenWithPopup: async () => 'mock-token-for-development',
      loginWithPopup: async () => Promise.resolve(console.log('Mock login with popup called')),
      getIdTokenClaims: async () => ({ __raw: 'mock-id-token-for-development' }),
      hasPermission: (permission: string): boolean => {
        return MOCK_USER.permissions.includes(permission);
      },
      hasRole: (role: string): boolean => {
        return MOCK_USER.roles.includes(role);
      },
      isAdmin: (): boolean => {
        return MOCK_USER.isAdmin;
      },
      loginWithReturnTo: (options?: Record<string, unknown>) => {
        console.log('Mock login with return to called', options);
      },
    };
    
    return mockAuth0 as ExtendedAuth0ContextInterface;
  }
  
  // Return the actual Auth0 context with our extensions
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
    loginWithReturnTo: (options?: Record<string, unknown>) => {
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