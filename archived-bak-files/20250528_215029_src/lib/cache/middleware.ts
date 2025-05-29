import { NextRequest, NextResponse } from 'next/server';
import { cacheGet, cacheSet } from './index';

interface CacheOptions {
  /**
   * TTL in seconds (default: 300)
   */
  ttl?: number;
  
  /**
   * Function to generate a cache key from the request
   * Default: use the URL as the key
   */
  keyFn?: (req: NextRequest) => string;
  
  /**
   * Whether to skip cache for certain conditions
   * Default: only cache GET requests
   */
  shouldSkipCache?: (req: NextRequest) => boolean;
  
  /**
   * Additional headers to add to the response
   */
  headers?: Record<string, string>;
}

/**
 * Middleware to cache API responses
 */
export async function withCache(
  req: NextRequest,
  handler: (req: NextRequest) => Promise<NextResponse>,
  options: CacheOptions = {}
): Promise<NextResponse> {
  const {
    ttl = 300,
    keyFn = (req) => req.nextUrl.toString(),
    shouldSkipCache = (req) => req.method !== 'GET',
    headers = {}
  } = options;
  
  // Skip cache based on conditions
  if (shouldSkipCache(req)) {
    return handler(req);
  }
  
  const cacheKey = `api:${keyFn(req)}`;
  
  // Try cache first
  const cached = await cacheGet<any>(cacheKey);
  if (cached) {
    return NextResponse.json(cached.data, {
      headers: {
        'X-Cache': 'HIT',
        'Cache-Control': `public, max-age=${ttl}`,
        ...headers,
        ...cached.headers
      }
    });
  }
  
  // If not in cache, execute handler
  const response = await handler(req);
  
  try {
    // Only cache successful responses
    if (response.status >= 200 && response.status < 300) {
      const responseData = await response.clone().json();
      
      // Extract headers from the response
      const responseHeaders: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });
      
      // Cache the result with response data and headers
      await cacheSet(
        cacheKey,
        { data: responseData, headers: responseHeaders },
        ttl
      );
    }
  } catch (error) {
    console.error('Error caching response:', error);
  }
  
  // Add cache header to indicate miss
  const newHeaders = new Headers(response.headers);
  newHeaders.set('X-Cache', 'MISS');
  
  // Add custom headers
  Object.entries(headers).forEach(([key, value]) => {
    newHeaders.set(key, value);
  });
  
  // Return original response with added headers
  return new NextResponse(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders
  });
}

/**
 * Usage example:
 * 
 * export async function GET(req: NextRequest) {
 *   return withCache(req, async () => {
 *     const data = await fetchSomeData();
 *     return NextResponse.json(data);
 *   }, {
 *     ttl: 60, // Cache for 1 minute
 *     keyFn: (req) => `products:${req.nextUrl.searchParams.get('category') || 'all'}`
 *   });
 * }
 */ 