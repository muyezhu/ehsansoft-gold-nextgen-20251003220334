import { redis } from '../redis';

const DEFAULT_TTL = 60 * 5; // 5 minutes in seconds
const MEMORY_CACHE = new Map<string, any>();
const MEMORY_CACHE_TIMESTAMPS = new Map<string, number>();
const MEMORY_FALLBACK = process.env.MEMORY_CACHE_FALLBACK === 'true';

// Clean up memory cache periodically
if (typeof window === 'undefined') { // Only run on server
  setInterval(() => {
    const now = Date.now();
    for (const [key, timestamp] of MEMORY_CACHE_TIMESTAMPS.entries()) {
      if (now > timestamp) {
        MEMORY_CACHE.delete(key);
        MEMORY_CACHE_TIMESTAMPS.delete(key);
      }
    }
  }, 60000); // every minute
}

/**
 * Get a value from cache
 * @param key Cache key
 * @returns Cached value or null if not found
 */
export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    // Try Redis first
    const data = await redis.get(key);
    if (data) {
      return JSON.parse(data) as T;
    }
    
    // Fall back to memory cache if enabled
    if (MEMORY_FALLBACK) {
      const memoryData = MEMORY_CACHE.get(key);
      const expiry = MEMORY_CACHE_TIMESTAMPS.get(key);
      
      if (memoryData && expiry && Date.now() < expiry) {
        return memoryData;
      }
    }
    
    return null;
  } catch (error) {
    console.error('Cache get error:', error);
    return null;
  }
}

/**
 * Set a value in cache
 * @param key Cache key
 * @param data Data to cache
 * @param ttlSeconds Time to live in seconds (default: 5 minutes)
 * @returns Success status
 */
export async function cacheSet<T>(
  key: string, 
  data: T, 
  ttlSeconds: number = DEFAULT_TTL
): Promise<boolean> {
  try {
    // Set in Redis
    await redis.set(key, JSON.stringify(data), 'EX', ttlSeconds);
    
    // Set in memory cache if fallback is enabled
    if (MEMORY_FALLBACK) {
      MEMORY_CACHE.set(key, data);
      MEMORY_CACHE_TIMESTAMPS.set(key, Date.now() + (ttlSeconds * 1000));
    }
    
    return true;
  } catch (error) {
    console.error('Cache set error:', error);
    
    // If Redis fails, still try memory cache
    if (MEMORY_FALLBACK) {
      MEMORY_CACHE.set(key, data);
      MEMORY_CACHE_TIMESTAMPS.set(key, Date.now() + (ttlSeconds * 1000));
      return true;
    }
    
    return false;
  }
}

/**
 * Invalidate a cache entry
 * @param key Cache key to invalidate
 * @returns Success status
 */
export async function cacheInvalidate(key: string): Promise<boolean> {
  try {
    await redis.del(key);
    
    if (MEMORY_FALLBACK) {
      MEMORY_CACHE.delete(key);
      MEMORY_CACHE_TIMESTAMPS.delete(key);
    }
    
    return true;
  } catch (error) {
    console.error('Cache invalidation error:', error);
    return false;
  }
}

/**
 * Invalidate cache entries by pattern
 * @param pattern Redis key pattern (e.g. "user:*")
 * @returns Success status
 */
export async function cacheInvalidatePattern(pattern: string): Promise<boolean> {
  try {
    const keys = await redis.keys(pattern);
    
    if (keys.length > 0) {
      await redis.del(...keys);
    }
    
    if (MEMORY_FALLBACK) {
      // Simple pattern matching for memory cache
      const regex = new RegExp(pattern.replace('*', '.*'));
      for (const key of MEMORY_CACHE.keys()) {
        if (regex.test(key)) {
          MEMORY_CACHE.delete(key);
          MEMORY_CACHE_TIMESTAMPS.delete(key);
        }
      }
    }
    
    return true;
  } catch (error) {
    console.error('Cache pattern invalidation error:', error);
    return false;
  }
} 