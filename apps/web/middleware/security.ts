import { NextFetchEvent, NextRequest, NextResponse } from 'next/server';
import { Redis } from '@upstash/redis';
import { Ratelimit } from '@upstash/ratelimit';

// Create Redis client for rate limiting
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || '',
  token: process.env.UPSTASH_REDIS_REST_TOKEN || '',
});

// Define rate limiters for different routes
const authLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, '1 m'), // 5 requests per minute
  analytics: true,
  prefix: 'ratelimit:auth',
});

const apiLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(20, '1 m'), // 20 requests per minute
  analytics: true,
  prefix: 'ratelimit:api',
});

const transactionLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, '1 m'), // 10 requests per minute
  analytics: true,
  prefix: 'ratelimit:transaction',
});

// Routes that should be rate limited
const authRoutes = ['/api/auth/login', '/api/auth/token', '/api/auth/refresh'];
const transactionRoutes = [
  '/api/wallet/withdraw',
  '/api/wallet/deposit',
  '/api/trading/order',
  '/api/trading/sell',
  '/api/trading/buy',
];

/**
 * Security middleware for rate limiting
 */
export async function securityMiddleware(
  req: NextRequest,
  event: NextFetchEvent
): Promise<NextResponse | undefined> {
  const { pathname } = req.nextUrl;
  const ip = req.ip || '127.0.0.1';
  
  // Skip rate limiting for local development if needed
  if (process.env.NODE_ENV === 'development' && process.env.SKIP_RATE_LIMIT === 'true') {
    return NextResponse.next();
  }

  try {
    let limiter;

    // Determine which rate limiter to use based on the route
    if (authRoutes.some(route => pathname.startsWith(route))) {
      limiter = authLimiter;
    } else if (transactionRoutes.some(route => pathname.startsWith(route))) {
      limiter = transactionLimiter;
    } else if (pathname.startsWith('/api/')) {
      limiter = apiLimiter;
    } else {
      // No rate limiting for non-API routes
      return NextResponse.next();
    }

    // Create a unique identifier with IP and route
    const identifier = `${ip}:${pathname}`;
    
    // Try to limit the request
    const { success, limit, reset, remaining } = await limiter.limit(identifier);

    // If rate limit exceeded
    if (!success) {
      const response = NextResponse.json(
        { error: 'Too many requests', retryAfter: reset - Date.now() },
        { status: 429 }
      );

      // Add rate limit headers to the response
      response.headers.set('X-RateLimit-Limit', limit.toString());
      response.headers.set('X-RateLimit-Remaining', remaining.toString());
      response.headers.set('X-RateLimit-Reset', reset.toString());
      response.headers.set('Retry-After', Math.ceil((reset - Date.now()) / 1000).toString());
      
      return response;
    }

    // Request is allowed, add rate limit headers to the response
    const response = NextResponse.next();
    response.headers.set('X-RateLimit-Limit', limit.toString());
    response.headers.set('X-RateLimit-Remaining', remaining.toString());
    response.headers.set('X-RateLimit-Reset', reset.toString());
    
    return response;
  } catch (error) {
    console.error('Rate limiting error:', error);
    // If rate limiting fails, allow the request but log the error
    return NextResponse.next();
  }
} 