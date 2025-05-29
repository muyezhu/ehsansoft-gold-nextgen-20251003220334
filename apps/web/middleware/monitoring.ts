import { NextRequest, NextResponse } from 'next/server';
import { metrics } from '@/lib/monitoring/metrics';

/**
 * Middleware for monitoring API requests
 * 
 * This middleware measures API performance and records metrics
 * for requests to API routes. It also adds proper headers for
 * monitoring-related responses.
 */
export async function monitoringMiddleware(
  req: NextRequest,
  handler: (req: NextRequest) => Promise<NextResponse>
): Promise<NextResponse> {
  // Skip non-API routes
  if (!req.nextUrl.pathname.startsWith('/api/')) {
    return handler(req);
  }
  
  // Track API route usage
  const routePath = req.nextUrl.pathname;
  const method = req.method;
  
  // Start timing
  const startTime = performance.now();
  
  try {
    // Process the request
    const response = await handler(req);
    
    // Measure time taken
    const duration = performance.now() - startTime;
    
    // Record metrics
    metrics.recordApiRequest(routePath, method, response.status);
    metrics.recordApiResponseTime(routePath, duration);
    
    // Add Server-Timing header in development
    if (process.env.NODE_ENV === 'development') {
      response.headers.set(
        'Server-Timing', 
        `api;desc="${routePath}";dur=${duration.toFixed(2)}`
      );
    }
    
    // For metrics endpoint, add no-cache headers
    if (routePath === '/api/metrics') {
      response.headers.set('Cache-Control', 'no-store, max-age=0');
    }
    
    return response;
  } catch (error) {
    // Record error metrics
    metrics.recordApiRequest(routePath, method, 500);
    
    // Re-throw to let error handlers deal with it
    throw error;
  }
}

/**
 * Utility function to wrap API route handlers with monitoring
 */
export function withMonitoring<T extends (req: NextRequest) => Promise<NextResponse>>(
  handler: T
): T {
  return (async (req: NextRequest) => {
    return monitoringMiddleware(req, handler);
  }) as T;
} 