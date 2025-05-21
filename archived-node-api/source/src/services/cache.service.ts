import { Redis } from 'ioredis';
import { RedisService } from '../core/redis';

interface CacheOptions {
  ttl?: number; // Time to live in seconds
  prefix?: string;
}

/**
 * Service for caching data using Redis
 */
export class CacheService {
  private redis: Redis;
  private defaultOptions: CacheOptions = {
    ttl: 3600, // 1 hour default
    prefix: '',
  };
  
  constructor(options: CacheOptions = {}) {
    this.redis = RedisService.getInstance();
    this.defaultOptions = { ...this.defaultOptions, ...options };
  }
  
  /**
   * Generate cache key with prefix
   */
  private getKey(key: string): string {
    return `${this.defaultOptions.prefix}${key}`;
  }
  
  /**
   * Get cached data
   * @param key Cache key
   * @returns Cached data or null if not found
   */
  async get<T>(key: string): Promise<T | null> {
    const data = await this.redis.get(this.getKey(key));
    if (!data) return null;
    
    try {
      return JSON.parse(data) as T;
    } catch (err) {
      return null;
    }
  }
  
  /**
   * Set data in cache
   * @param key Cache key
   * @param value Data to cache
   * @param options Cache options (override defaults)
   */
  async set(key: string, value: any, options?: CacheOptions): Promise<void> {
    const ttl = options?.ttl || this.defaultOptions.ttl;
    const stringValue = JSON.stringify(value);
    
    if (ttl) {
      await this.redis.setex(this.getKey(key), ttl, stringValue);
    } else {
      await this.redis.set(this.getKey(key), stringValue);
    }
  }
  
  /**
   * Delete a cached key
   * @param key Cache key
   */
  async delete(key: string): Promise<void> {
    await this.redis.del(this.getKey(key));
  }
  
  /**
   * Delete multiple keys using a pattern
   * @param pattern Key pattern with wildcards (*)
   */
  async invalidatePattern(pattern: string): Promise<void> {
    const keys = await this.redis.keys(this.getKey(pattern));
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }
  
  /**
   * Clear all cache (use with caution)
   */
  async clear(): Promise<void> {
    await this.redis.flushdb();
  }
  
  /**
   * Cache the result of a function
   * @param key Cache key
   * @param fn Function to execute and cache result
   * @param options Cache options
   * @returns Function result (from cache or fresh)
   */
  async remember<T>(key: string, fn: () => Promise<T>, options?: CacheOptions): Promise<T> {
    const cached = await this.get<T>(key);
    
    if (cached !== null) {
      return cached;
    }
    
    const fresh = await fn();
    await this.set(key, fresh, options);
    
    return fresh;
  }
}
