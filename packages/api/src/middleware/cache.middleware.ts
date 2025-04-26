import { NextFunction, Request, Response } from 'express';
import { CacheService } from '../services/cache.service';

interface CacheMiddlewareOptions {
  ttl?: number;
  keyFn?: (req: Request) => string;
  prefix?: string;
  condition?: (req: Request) => boolean;
}

/**
 * Middleware to cache API responses
 * @param options Cache options
 */
export function cacheMiddleware(options: CacheMiddlewareOptions = {}) {
  const cacheService = new CacheService({
    ttl: options.ttl,
    prefix: options.prefix,
  });
  
  return async (req: Request, res: Response, next: NextFunction) => {
    // Skip cache for non-GET requests
    if (req.method !== 'GET') {
      return next();
    }
    
    // Check custom condition
    if (options.condition && !options.condition(req)) {
      return next();
    }
    
    // Generate cache key
    const keyFn = options.keyFn || ((req) => req.originalUrl);
    const cacheKey = keyFn(req);
    
    try {
      // Try to get from cache
      const cachedData = await cacheService.get(cacheKey);
      
      if (cachedData) {
        // Cache hit
        res.setHeader('X-Cache', 'HIT');
        return res.json(cachedData);
      }
      
      // Cache miss - store original res.json function
      const originalJson = res.json.bind(res);
      
      // Override res.json to intercept the response
      res.json = (data: any) => {
        // Store in cache
        cacheService.set(cacheKey, data);
        
        // Set header
        res.setHeader('X-Cache', 'MISS');
        
        // Call original json function
        return originalJson(data);
      };
      
      next();
    } catch (error) {
      // If cache fails, continue without caching
      next();
    }
  };
}

/**
 * Middleware to clear cache for specific patterns
 * @param patterns Array of cache key patterns to clear
 */
export function clearCacheMiddleware(patterns: string[]) {
  const cacheService = new CacheService();
  
  return async (req: Request, res: Response, next: NextFunction) => {
    // Skip for GET requests
    if (req.method === 'GET') {
      return next();
    }
    
    // Store original end function
    const originalEnd = res.end.bind(res);
    
    // Override res.end to clear cache after response is sent
    res.end = ((...args: any[]) => {
      // Only clear cache if response is successful
      if (res.statusCode >= 200 && res.statusCode < 300) {
        // Clear cache asynchronously
        Promise.all(patterns.map(pattern => cacheService.invalidatePattern(pattern)))
          .catch(err => console.error('Error clearing cache:', err));
      }
      
      // Call original end function
      return originalEnd(...args);
    }) as any;
    
    next();
  };
}
