'use client';

import React, { ReactNode, useEffect } from 'react';
import Auth0ProviderWrapper from './Auth0Provider';
import { setupApiAuthInterceptors } from '@/lib/api';
import { useAuth0 } from '@auth0/auth0-react';

interface AuthProviderProps {
  children: ReactNode;
}

/**
 * Main authentication provider that wraps the application
 * This component integrates Auth0 with our API by setting up interceptors
 */
export function AuthProvider({ children }: AuthProviderProps) {
  return (
    <Auth0ProviderWrapper>
      <ApiAuthSetup>
        {children}
      </ApiAuthSetup>
    </Auth0ProviderWrapper>
  );
}

/**
 * Component to setup API authentication interceptors
 * This must be a child of Auth0Provider to access the useAuth0 hook
 */
function ApiAuthSetup({ children }: { children: ReactNode }) {
  const { getAccessTokenSilently, isAuthenticated } = useAuth0();
  
  useEffect(() => {
    if (isAuthenticated) {
      // Setup API interceptors with Auth0 token getter
      setupApiAuthInterceptors(getAccessTokenSilently);
    }
  }, [isAuthenticated, getAccessTokenSilently]);
  
  return <>{children}</>;
}

export default AuthProvider; 