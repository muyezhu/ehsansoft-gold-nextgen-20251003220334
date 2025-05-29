import { NextRequest, NextResponse } from 'next/server';

// Simple in-memory store for rate limiting
// In production, use Redis or another distributed store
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
  
  // Admin operations 
  '/api/admin': 30,               // 30 admin requests per minute
  
  // Default for any API route
  'default': 60                   // 60 requests per minute
};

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
  
  // Get the appropriate rate limit
  const limit = getRateLimit(path);
  
  // Get current timestamp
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
    
    return null; // Allow the request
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
          'X-RateLimit-Reset': `${Math.ceil(rateLimitStore[key].resetAt / 1000)}`
        }
      }
    );
  }
  
  // Add rate limit headers
  const response = NextResponse.next();
  response.headers.set('X-RateLimit-Limit', `${limit}`);
  response.headers.set('X-RateLimit-Remaining', `${limit - rateLimitStore[key].count}`);
  response.headers.set('X-RateLimit-Reset', `${Math.ceil(rateLimitStore[key].resetAt / 1000)}`);
  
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