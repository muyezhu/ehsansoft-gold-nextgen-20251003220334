/**
 * Request ID Utility
 * 
 * Provides functions to generate, store, and retrieve request IDs for tracking
 * and correlation purposes across API calls.
 */

import { v4 as uuidv4 } from 'uuid';

// Request ID storage using React Context would be better, but
// this is a simple implementation for demonstration purposes
let currentRequestId: string | null = null;

/**
 * Generate a simple unique ID for request tracing
 */
function generateSimpleId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 10);
  return `req_${timestamp}_${random}`;
}

/**
 * Generates a unique request ID for API calls and tracing
 * Format: req_[timestamp]_[random uuid]
 * 
 * @returns {string} A unique request ID
 */
export function generateRequestId(): string {
  const timestamp = Date.now();
  const uuid = uuidv4().replace(/-/g, '');
  return `req_${timestamp}_${uuid}`;
}

/**
 * Get the current request ID, or generate a new one if none exists
 */
export function getCurrentRequestId(): string {
  if (!currentRequestId) {
    currentRequestId = generateRequestId();
  }
  return currentRequestId;
}

/**
 * Set the current request ID
 */
export function setCurrentRequestId(requestId: string): void {
  currentRequestId = requestId;
}

/**
 * Clear the current request ID
 */
export function resetCurrentRequestId(): void {
  currentRequestId = null;
}

/**
 * Add request ID to fetch options
 */
export function withRequestId(options: RequestInit = {}): RequestInit {
  const requestId = getCurrentRequestId();
  const headers = new Headers(options.headers || {});
  
  // Add request ID to headers
  headers.set('X-Request-ID', requestId);
  
  return {
    ...options,
    headers
  };
}

/**
 * Create a fetch wrapper that automatically adds request ID
 */
export function createTracedFetch(baseFetch = fetch): typeof fetch {
  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const tracedInit = withRequestId(init);
    return baseFetch(input, tracedInit);
  };
}

// Export a traced fetch instance
export const tracedFetch = createTracedFetch(fetch);

/**
 * Creates headers with the request ID for API calls
 * 
 * @param {Record<string, string>} [additionalHeaders] - Additional headers to include
 * @returns {Record<string, string>} Headers including the X-Request-ID
 */
export function createHeadersWithRequestId(additionalHeaders?: Record<string, string>): Record<string, string> {
  const requestId = getCurrentRequestId();
  return {
    'X-Request-ID': requestId,
    ...additionalHeaders,
  };
} 