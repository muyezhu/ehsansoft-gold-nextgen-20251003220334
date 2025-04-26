/**
 * Utility for making authenticated API requests
 */

import { getSession } from 'next-auth/react';

/**
 * Wraps the fetch API with authentication token from the session
 * @param url URL to fetch
 * @param options Fetch options
 * @returns Fetch response
 */
export async function fetchWithAuth(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const session = await getSession();
  // Access token might be stored in different places depending on Auth0 setup
  const token = session?.user?.token || (session as any)?.accessToken;
  
  const headers = new Headers(options.headers || {});
  
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  
  return fetch(url, {
    ...options,
    headers,
  });
}

/**
 * Handles API errors and returns a formatted error message
 * @param error Error object from fetch
 * @returns Formatted error message
 */
export function handleApiError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unknown error occurred';
} 