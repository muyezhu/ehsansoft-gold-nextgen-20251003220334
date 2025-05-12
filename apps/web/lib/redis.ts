import { Redis, Cluster } from 'ioredis';

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
const USE_CLUSTER = process.env.REDIS_CLUSTER === 'true';

let client;

if (USE_CLUSTER) {
  const nodes = REDIS_URL.split(',').map(url => {
    const [host, port] = url.replace('redis://', '').split(':');
    return { host, port: parseInt(port) };
  });
  
  client = new Cluster(nodes, {
    redisOptions: {
      password: process.env.REDIS_PASSWORD,
      tls: process.env.REDIS_TLS === 'true' ? {} : undefined
    },
    scaleReads: 'slave'
  });
} else {
  client = new Redis(REDIS_URL, {
    password: process.env.REDIS_PASSWORD,
    tls: process.env.REDIS_TLS === 'true' ? {} : undefined
  });
}

export const redis = client;

// Create a duplicate client for subscribers
export function createSubscriber() {
  if (USE_CLUSTER) {
    const nodes = REDIS_URL.split(',').map(url => {
      const [host, port] = url.replace('redis://', '').split(':');
      return { host, port: parseInt(port) };
    });
    
    return new Cluster(nodes, {
      redisOptions: {
        password: process.env.REDIS_PASSWORD,
        tls: process.env.REDIS_TLS === 'true' ? {} : undefined
      }
    });
  } else {
    return redis.duplicate();
  }
} 