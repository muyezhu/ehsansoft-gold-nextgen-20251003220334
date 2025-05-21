import Redis from 'ioredis';
import { logger } from './logger';

// Configuration from environment variables with sensible defaults
const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '0'),
  keyPrefix: process.env.REDIS_KEY_PREFIX || 'melli:',
};

/**
 * Redis service singleton that manages Redis connections
 */
export class RedisService {
  private static instance: Redis;
  
  /**
   * Get a Redis instance (creates one if it doesn't exist)
   */
  static getInstance(): Redis {
    if (!this.instance) {
      this.instance = new Redis(redisConfig);
      
      this.instance.on('error', (err) => {
        logger.error('Redis connection error:', err);
      });
      
      this.instance.on('connect', () => {
        logger.info('Connected to Redis server');
      });
    }
    
    return this.instance;
  }
  
  /**
   * Close Redis connection (useful for tests and process shutdown)
   */
  static async close(): Promise<void> {
    if (this.instance) {
      await this.instance.quit();
      this.instance = null;
    }
  }
} 