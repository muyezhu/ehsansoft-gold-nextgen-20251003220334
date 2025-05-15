/**
 * Auth0 Provider Wrapper Component
 * 
 * This component wraps the Auth0Provider from @auth0/auth0-react
 * and provides consistent configuration across the app.
 */
'use client';

import { ReactNode } from 'react';
import { Auth0Provider } from '@auth0/auth0-react';
import { useRouter } from 'next/navigation';

interface Auth0ProviderWrapperProps {
  children: ReactNode;
}

export default function Auth0ProviderWrapper({ children }: Auth0ProviderWrapperProps) {
  const router = useRouter();
  
  const domain = process.env.NEXT_PUBLIC_AUTH0_DOMAIN || '';
  const clientId = process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID || '';
  const audience = process.env.NEXT_PUBLIC_AUTH0_AUDIENCE || '';
  
  // Handle Auth0 redirect callback
  const onRedirectCallback = (appState: any) => {
    // Redirect to the URL specified in appState or to the home page
    router.replace(appState?.returnTo || '/dashboard');
  };
  
  return (
    <Auth0Provider
      domain={domain}
      clientId={clientId}
      authorizationParams={{
        redirect_uri: typeof window !== 'undefined' ? window.location.origin : '',
        audience: audience,
        scope: 'openid profile email read:orders write:orders read:wallet write:wallet'
      }}
      onRedirectCallback={onRedirectCallback}
      useRefreshTokens={true}
      cacheLocation="localstorage"
    >
      {children}
    </Auth0Provider>
  );
} 