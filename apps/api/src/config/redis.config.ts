import { registerAs } from '@nestjs/config';

export default registerAs('redis', () => ({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
  password: process.env.REDIS_PASSWORD || undefined,
  db: parseInt(process.env.REDIS_DB || '0', 10),
  
  // Connection options
  retryStrategy: (times: number) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  enableOfflineQueue: true,
  
  // Performance tuning
  lazyConnect: false,
  keepAlive: 30000,
  connectTimeout: 10000,
  
  // Key prefixes
  cachePrefix: process.env.REDIS_CACHE_PREFIX || 'cache:',
  sessionPrefix: process.env.REDIS_SESSION_PREFIX || 'session:',
  
  // TTL defaults (in seconds)
  defaultTtl: parseInt(process.env.REDIS_DEFAULT_TTL || '3600', 10), // 1 hour
  sessionTtl: parseInt(process.env.REDIS_SESSION_TTL || '86400', 10), // 24 hours
  cacheTtl: parseInt(process.env.REDIS_CACHE_TTL || '300', 10), // 5 minutes
}));
