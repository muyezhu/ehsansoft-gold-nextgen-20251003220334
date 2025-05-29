import { NextRequest, NextResponse } from 'next/server';
import { Redis } from '@upstash/redis';
import { Ratelimit } from '@upstash/ratelimit';

// Initialize Redis client for distributed rate limiting
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || '',
  token: process.env.UPSTASH_REDIS_REST_TOKEN || '',
});

// Fallback to in-memory store if Redis is not configured
interface RateLimitStore {
  [key: string]: {
    count: number;
    resetAt: number;
  };
}

const rateLimitStore: RateLimitStore = {};

// Rate limit window in seconds
const WINDOW_SIZE = 60;

// Rate limit configuration for different paths
const RATE_LIMITS: Record<string, number> = {
  // Authentication endpoints
  '/api/auth/login': 5,           // 5 attempts per minute
  '/api/auth/register': 3,        // 3 attempts per minute
  '/api/auth/reset-password': 3,  // 3 attempts per minute
  '/api/phone-verification/send-otp': 3, // 3 OTP requests per minute
  '/api/phone-verification/verify-otp': 5, // 5 verification attempts per minute
  
  // Financial operations
  '/api/wallet/withdraw': 5,      // 5 withdraw attempts per minute
  '/api/orders/create': 10,       // 10 order creations per minute
  '/api/trading/buy': 10,         // 10 buy orders per minute
  '/api/trading/sell': 10,        // 10 sell orders per minute
  '/api/wallet/deposit': 10,      // 10 deposit requests per minute
  
  // Admin operations 
  '/api/admin': 30,               // 30 admin requests per minute
  
  // Default for any API route
  'default': 60                   // 60 requests per minute
};

// Rate limiters mapped to different path prefixes (using Upstash Redis)
const rateLimiters: Record<string, Ratelimit> = {};

// Initialize Upstash rate limiters for each configured path
function initializeRateLimiters() {
  // Only initialize if Redis is configured
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    for (const [path, limit] of Object.entries(RATE_LIMITS)) {
      // Create a limiter with a sliding window
      const prefix = path === 'default' ? 'api' : path.replace(/\//g, '_');
      
      rateLimiters[path] = new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(limit, `${WINDOW_SIZE} s`),
        analytics: true,
        prefix: `ratelimit:${prefix}`,
      });
    }
    
    console.info('Redis rate limiters initialized');
  } else {
    console.warn('Redis not configured, using in-memory rate limiting (not suitable for production)');
  }
}

// Initialize rate limiters
initializeRateLimiters();

/**
 * Get the appropriate rate limit for a path
 */
function getRateLimit(path: string): number {
  // Check for exact matches first
  if (path in RATE_LIMITS) {
    return RATE_LIMITS[path];
  }
  
  // Check for prefix matches
  for (const prefix of Object.keys(RATE_LIMITS)) {
    if (prefix !== 'default' && path.startsWith(prefix)) {
      return RATE_LIMITS[prefix];
    }
  }
  
  // Return default limit
  return RATE_LIMITS.default;
}

/**
 * Get the appropriate rate limiter for a path
 */
function getRateLimiter(path: string): Ratelimit | null {
  // Check for exact matches first
  if (path in rateLimiters) {
    return rateLimiters[path];
  }
  
  // Check for prefix matches
  for (const prefix of Object.keys(rateLimiters)) {
    if (prefix !== 'default' && path.startsWith(prefix)) {
      return rateLimiters[prefix];
    }
  }
  
  // Return default limiter
  return rateLimiters.default || null;
}

/**
 * Rate limiting middleware
 * Limits the number of requests from a single IP within a time window
 */
export async function rateLimit(req: NextRequest): Promise<NextResponse | null> {
  // Only apply rate limiting to API routes
  if (!req.nextUrl.pathname.startsWith('/api/')) {
    return null;
  }
  
  // Get client IP (or header if behind proxy)
  const ip = req.ip || req.headers.get('x-forwarded-for') || 'unknown';
  const path = req.nextUrl.pathname;
  
  // Create a unique key for this IP and path
  const key = `${ip}:${path}`;
  
  // Check if Redis rate limiters are available
  const rateLimiter = getRateLimiter(path);
  
  if (rateLimiter) {
    try {
      // Use Upstash Redis rate limiter
      const { success, limit, reset, remaining } = await rateLimiter.limit(key);
      
      // If rate limited
      if (!success) {
        return new NextResponse(
          JSON.stringify({
            success: false,
            error: 'Too many requests',
            message: 'Rate limit exceeded. Please try again later.'
          }),
          {
            status: 429,
            headers: {
              'Content-Type': 'application/json',
              'Retry-After': Math.ceil((reset - Date.now()) / 1000).toString(),
              'X-RateLimit-Limit': limit.toString(),
              'X-RateLimit-Remaining': '0',
              'X-RateLimit-Reset': Math.ceil(reset / 1000).toString(),
              // Add security headers
              'X-Content-Type-Options': 'nosniff',
              'X-XSS-Protection': '1; mode=block',
              'Referrer-Policy': 'strict-origin-when-cross-origin',
            }
          }
        );
      }
      
      // Request is allowed, add rate limit headers
      const response = NextResponse.next();
      
      // Set rate limit headers
      response.headers.set('X-RateLimit-Limit', limit.toString());
      response.headers.set('X-RateLimit-Remaining', remaining.toString());
      response.headers.set('X-RateLimit-Reset', Math.ceil(reset / 1000).toString());
      
      // Add security headers
      response.headers.set('X-Content-Type-Options', 'nosniff');
      response.headers.set('X-XSS-Protection', '1; mode=block');
      response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
      
      return response;
    } catch (error) {
      console.error('Redis rate limiting error:', error);
      // Fall back to in-memory rate limiting
    }
  }
  
  // Fallback to in-memory rate limiting if Redis fails or is not configured
  const limit = getRateLimit(path);
  const now = Date.now();
  
  // Initialize or get existing record
  if (!rateLimitStore[key] || rateLimitStore[key].resetAt < now) {
    rateLimitStore[key] = {
      count: 1,
      resetAt: now + (WINDOW_SIZE * 1000)
    };
    
    // Clean up expired entries every 100 requests
    if (Object.keys(rateLimitStore).length % 100 === 0) {
      cleanupStore();
    }
    
    // Add security headers even when not rate limited
    const response = NextResponse.next();
    response.headers.set('X-RateLimit-Limit', `${limit}`);
    response.headers.set('X-RateLimit-Remaining', `${limit - 1}`);
    response.headers.set('X-RateLimit-Reset', `${Math.ceil(rateLimitStore[key].resetAt / 1000)}`);
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('X-XSS-Protection', '1; mode=block');
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    
    return response;
  }
  
  // Increment count
  rateLimitStore[key].count++;
  
  // Check if over limit
  if (rateLimitStore[key].count > limit) {
    // Return rate limit response
    return new NextResponse(
      JSON.stringify({
        success: false,
        error: 'Too many requests',
        message: 'Rate limit exceeded. Please try again later.'
      }),
      {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': `${Math.ceil((rateLimitStore[key].resetAt - now) / 1000)}`,
          'X-RateLimit-Limit': `${limit}`,
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': `${Math.ceil(rateLimitStore[key].resetAt / 1000)}`,
          // Add security headers
          'X-Content-Type-Options': 'nosniff',
          'X-XSS-Protection': '1; mode=block',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
        }
      }
    );
  }
  
  // Add rate limit and security headers
  const response = NextResponse.next();
  response.headers.set('X-RateLimit-Limit', `${limit}`);
  response.headers.set('X-RateLimit-Remaining', `${limit - rateLimitStore[key].count}`);
  response.headers.set('X-RateLimit-Reset', `${Math.ceil(rateLimitStore[key].resetAt / 1000)}`);
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  return response;
}

/**
 * Clean up expired entries from the rate limit store
 */
function cleanupStore() {
  const now = Date.now();
  
  for (const key in rateLimitStore) {
    if (rateLimitStore[key].resetAt < now) {
      delete rateLimitStore[key];
    }
  }
} 