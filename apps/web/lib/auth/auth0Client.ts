"use client";

/**
 * This utility makes the Auth0 client available globally for services
 * to access outside of React components
 */

import { createAuth0Client, Auth0Client, GetTokenSilentlyOptions } from '@auth0/auth0-spa-js';

let auth0Client: Auth0Client | null = null;
let isInitializing = false;
let initializationPromise: Promise<Auth0Client> | null = null;

// Initialize the Auth0 client
export async function initializeAuth0Client(): Promise<Auth0Client> {
  // If already initialized or initializing, return the existing promise
  if (auth0Client) {
    return auth0Client;
  }
  
  if (isInitializing && initializationPromise) {
    return initializationPromise;
  }
  
  isInitializing = true;
  
  // Get Auth0 configuration from environment
  const domain = process.env.NEXT_PUBLIC_AUTH0_DOMAIN || '';
  const clientId = process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID || '';
  const audience = process.env.NEXT_PUBLIC_AUTH0_AUDIENCE || '';
  
  // Create initialization promise
  initializationPromise = createAuth0Client({
    domain,
    clientId,
    authorizationParams: {
      audience,
      redirect_uri: typeof window !== 'undefined' ? window.location.origin : '',
    },
    cacheLocation: 'localstorage',
    useRefreshTokens: true,
  });
  
  try {
    // Wait for client to initialize
    auth0Client = await initializationPromise;
    
    // Expose client globally for services to access
    if (typeof window !== 'undefined') {
      window.__auth0Client = {
        getTokenSilently: async (options?: GetTokenSilentlyOptions) => {
          if (!auth0Client) {
            throw new Error('Auth0 client not initialized');
          }
          return auth0Client.getTokenSilently(options);
        }
      };
    }
    
    return auth0Client;
  } catch (error) {
    console.error('Failed to initialize Auth0 client:', error);
    isInitializing = false;
    initializationPromise = null;
    throw error;
  }
}

// Get token silently with caching
let cachedToken: string | null = null;
let tokenExpiryTime: number | null = null;

export async function getTokenSilently(options?: GetTokenSilentlyOptions): Promise<string> {
  // Check if we have a valid cached token
  const now = Date.now();
  if (cachedToken && tokenExpiryTime && now < tokenExpiryTime) {
    return cachedToken;
  }
  
  // Initialize client if not already done
  if (!auth0Client) {
    await initializeAuth0Client();
  }
  
  if (!auth0Client) {
    throw new Error('Auth0 client not initialized');
  }
  
  try {
    const token = await auth0Client.getTokenSilently(options);
    
    // Cache the token with 5 minute buffer before expiry
    cachedToken = token;
    tokenExpiryTime = now + (55 * 60 * 1000); // Assuming 1hr token, expire after 55min
    
    return token;
  } catch (error) {
    console.error('Failed to get token silently:', error);
    throw error;
  }
}

// Type definition for the global window object
declare global {
  interface Window {
    __auth0Client?: {
      getTokenSilently(options?: GetTokenSilentlyOptions): Promise<string>;
    };
  }
} 