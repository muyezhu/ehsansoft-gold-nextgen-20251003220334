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
  
  // Get environment variables or use development defaults
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  // Use development placeholders in development environment if values are missing
  const domain = process.env.NEXT_PUBLIC_AUTH0_DOMAIN || (isDevelopment ? 'dev-melligold.auth0.com' : '');
  const clientId = process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID || (isDevelopment ? 'mock_client_id_for_development' : '');
  const audience = process.env.NEXT_PUBLIC_AUTH0_AUDIENCE || (isDevelopment ? 'https://api.melligold.com' : '');
  
  // Log configuration in development mode
  if (isDevelopment) {
    console.log('Auth0 Configuration:', { 
      domain, 
      clientId: clientId ? `${clientId.substring(0, 3)}...${clientId.substring(clientId.length - 3)}` : 'missing', 
      audience 
    });
  }
  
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
      // Use cookies instead of localStorage for better security against XSS attacks
      cacheLocation="memory"
      cookieDomain={typeof window !== 'undefined' ? window.location.hostname : undefined}
      useCookiesForTransactions={true}
    >
      {children}
    </Auth0Provider>
  );
} 