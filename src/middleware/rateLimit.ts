import { Request, Response, NextFunction } from 'express';
import { TooManyRequestsError } from '../types/errors';
import logger from '../utils/logger';

/**
 * Rate limit configuration options
 */
export interface RateLimitConfig {
  /** Maximum number of requests allowed in the window */
  max: number;
  /** Time window in milliseconds */
  windowMs: number;
  /** Message to send when rate limit is exceeded */
  message?: string;
  /** Status code to return when rate limit is exceeded */
  statusCode?: number;
  /** Key generator function to identify unique clients */
  keyGenerator?: (req: Request) => string;
  /** Handler function called when rate limit is exceeded */
  handler?: (req: Request, res: Response, next: NextFunction) => void;
  /** Skip rate limiting for certain requests */
  skip?: (req: Request) => boolean;
  /** Whether to send rate limit headers */
  standardHeaders?: boolean;
  /** Whether to send legacy X-RateLimit headers */
  legacyHeaders?: boolean;
  /** Store implementation for distributed systems */
  store?: RateLimitStore;
}

/**
 * Rate limit store interface for tracking requests
 */
export interface RateLimitStore {
  increment(key: string): Promise<{ count: number; resetTime: number }>;
  decrement(key: string): Promise<void>;
  reset(key: string): Promise<void>;
  resetAll(): Promise<void>;
}

/**
 * Rate limit info for a specific client
 */
interface RateLimitInfo {
  count: number;
  resetTime: number;
  firstRequest: number;
}

/**
 * In-memory store implementation for rate limiting
 * For production, consider using Redis or another distributed cache
 */
export class MemoryStore implements RateLimitStore {
  private store: Map<string, RateLimitInfo> = new Map();
  private windowMs: number;
  private cleanupInterval: NodeJS.Timeout;

  constructor(windowMs: number) {
    this.windowMs = windowMs;
    
    // Clean up expired entries every minute
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 60000);
  }

  async increment(key: string): Promise<{ count: number; resetTime: number }> {
    const now = Date.now();
    const existing = this.store.get(key);

    if (!existing || now > existing.resetTime) {
      // Create new entry
      const info: RateLimitInfo = {
        count: 1,
        resetTime: now + this.windowMs,
        firstRequest: now,
      };
      this.store.set(key, info);
      return { count: 1, resetTime: info.resetTime };
    }

    // Increment existing entry
    existing.count++;
    this.store.set(key, existing);
    return { count: existing.count, resetTime: existing.resetTime };
  }

  async decrement(key: string): Promise<void> {
    const existing = this.store.get(key);
    if (existing && existing.count > 0) {
      existing.count--;
      this.store.set(key, existing);
    }
  }

  async reset(key: string): Promise<void> {
    this.store.delete(key);
  }

  async resetAll(): Promise<void> {
    this.store.clear();
  }

  /**
   * Remove expired entries from store
   */
  private cleanup(): void {
    const now = Date.now();
    let cleanedCount = 0;

    for (const [key, info] of this.store.entries()) {
      if (now > info.resetTime) {
        this.store.delete(key);
        cleanedCount++;
      }
    }

    if (cleanedCount > 0) {
      logger.debug(`Rate limit store cleaned up ${cleanedCount} expired entries`);
    }
  }

  /**
   * Clean up interval on shutdown
   */
  destroy(): void {
    clearInterval(this.cleanupInterval);
    this.store.clear();
  }

  /**
   * Get current store size (for monitoring)
   */
  getSize(): number {
    return this.store.size;
  }
}

/**
 * Default key generator using IP address
 */
const defaultKeyGenerator = (req: Request): string => {
  return req.ip || req.socket.remoteAddress || 'unknown';
};

/**
 * Default rate limit exceeded handler
 */
const defaultHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
  message: string,
  statusCode: number
): void => {
  const error = new TooManyRequestsError(message);
  logger.warn('Rate limit exceeded', {
    ip: req.ip,
    path: req.path,
    method: req.method,
  });
  
  res.status(statusCode).json({
    status: 'error',
    message: error.message,
    code: error.code,
    retryAfter: res.getHeader('Retry-After'),
  });
};

/**
 * Create rate limiting middleware
 */
export const createRateLimit = (options: RateLimitConfig) => {
  const {
    max,
    windowMs,
    message = `Too many requests, please try again later`,
    statusCode = 429,
    keyGenerator = defaultKeyGenerator,
    handler,
    skip,
    standardHeaders = true,
    legacyHeaders = true,
    store = new MemoryStore(windowMs),
  } = options;

  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Skip if skip function returns true
      if (skip && skip(req)) {
        return next();
      }

      // Generate unique key for this client
      const key = keyGenerator(req);

      // Increment request count
      const { count, resetTime } = await store.increment(key);

      // Calculate remaining requests
      const remaining = Math.max(0, max - count);
      const resetTimeSeconds = Math.ceil(resetTime / 1000);
      const retryAfterSeconds = Math.ceil((resetTime - Date.now()) / 1000);

      // Set rate limit headers
      if (standardHeaders) {
        res.setHeader('RateLimit-Limit', max);
        res.setHeader('RateLimit-Remaining', remaining);
        res.setHeader('RateLimit-Reset', resetTimeSeconds);
      }

      if (legacyHeaders) {
        res.setHeader('X-RateLimit-Limit', max);
        res.setHeader('X-RateLimit-Remaining', remaining);
        res.setHeader('X-RateLimit-Reset', resetTimeSeconds);
      }

      // Check if rate limit exceeded
      if (count > max) {
        res.setHeader('Retry-After', retryAfterSeconds);
        
        if (handler) {
          return handler(req, res, next);
        }
        
        return defaultHandler(req, res, next, message, statusCode);
      }

      next();
    } catch (error) {
      logger.error('Rate limit middleware error', error);
      // On error, allow the request through rather than blocking
      next();
    }
  };
};

/**
 * Preset rate limiters for common use cases
 */

/**
 * Strict rate limiter for sensitive endpoints (e.g., login, password reset)
 * 5 requests per 15 minutes
 */
export const strictRateLimit = createRateLimit({
  max: 5,
  windowMs: 15 * 60 * 1000, // 15 minutes
  message: 'Too many attempts, please try again later',
});

/**
 * Moderate rate limiter for API endpoints
 * 100 requests per 15 minutes
 */
export const apiRateLimit = createRateLimit({
  max: 100,
  windowMs: 15 * 60 * 1000, // 15 minutes
  message: 'Too many API requests, please try again later',
});

/**
 * Lenient rate limiter for general endpoints
 * 1000 requests per 15 minutes
 */
export const generalRateLimit = createRateLimit({
  max: 1000,
  windowMs: 15 * 60 * 1000, // 15 minutes
  message: 'Too many requests, please slow down',
});

/**
 * Create rate limiter by API key or user ID
 */
export const createUserRateLimit = (options: Omit<RateLimitConfig, 'keyGenerator'>) => {
  return createRateLimit({
    ...options,
    keyGenerator: (req: Request) => {
      // Try to get user ID from auth context
      const userId = (req as any).user?.id;
      if (userId) {
        return `user:${userId}`;
      }

      // Fall back to API key if present
      const apiKey = req.get('X-API-Key');
      if (apiKey) {
        return `apikey:${apiKey}`;
      }

      // Fall back to IP address
      return `ip:${req.ip || 'unknown'}`;
    },
  });
};

/**
 * Create rate limiter for specific paths
 */
export const createPathRateLimit = (
  path: string | RegExp,
  options: RateLimitConfig
) => {
  return createRateLimit({
    ...options,
    skip: (req: Request) => {
      if (typeof path === 'string') {
        return !req.path.startsWith(path);
      }
      return !path.test(req.path);
    },
  });
};

/**
 * Rate limiter configuration by endpoint
 */
export interface EndpointRateLimitConfig {
  [endpoint: string]: RateLimitConfig;
}

/**
 * Create dynamic rate limiter based on endpoint
 */
export const createEndpointRateLimit = (config: EndpointRateLimitConfig) => {
  // Create individual rate limiters for each endpoint
  const limiters = new Map<string, ReturnType<typeof createRateLimit>>();
  
  for (const [endpoint, options] of Object.entries(config)) {
    limiters.set(endpoint, createRateLimit(options));
  }

  // Default rate limiter
  const defaultLimiter = createRateLimit({
    max: 100,
    windowMs: 15 * 60 * 1000,
    message: 'Too many requests',
  });

  return (req: Request, res: Response, next: NextFunction): void => {
    // Find matching limiter
    for (const [endpoint, limiter] of limiters.entries()) {
      if (req.path.startsWith(endpoint)) {
        return limiter(req, res, next);
      }
    }

    // Use default limiter if no match
    defaultLimiter(req, res, next);
  };
};

/**
 * Rate limiter for login endpoints
 * Prevents brute force attacks
 */
export const loginRateLimit = createRateLimit({
  max: 5,
  windowMs: 15 * 60 * 1000, // 15 minutes
  message: 'Too many login attempts, please try again later',
  keyGenerator: (req: Request) => {
    // Rate limit by username/email if present in body
    const identifier = req.body?.email || req.body?.username || req.body?.phone;
    if (identifier) {
      return `login:${identifier}:${req.ip}`;
    }
    return `login:${req.ip}`;
  },
});

/**
 * Rate limiter for registration endpoints
 * Prevents spam registrations
 */
export const registerRateLimit = createRateLimit({
  max: 3,
  windowMs: 60 * 60 * 1000, // 1 hour
  message: 'Too many registration attempts, please try again later',
});

/**
 * Rate limiter for password reset endpoints
 */
export const passwordResetRateLimit = createRateLimit({
  max: 3,
  windowMs: 60 * 60 * 1000, // 1 hour
  message: 'Too many password reset requests, please try again later',
  keyGenerator: (req: Request) => {
    const email = req.body?.email;
    if (email) {
      return `reset:${email}`;
    }
    return `reset:${req.ip}`;
  },
});

/**
 * Rate limiter for file upload endpoints
 */
export const uploadRateLimit = createRateLimit({
  max: 10,
  windowMs: 60 * 60 * 1000, // 1 hour
  message: 'Too many upload requests, please try again later',
});

/**
 * Rate limiter for search endpoints
 */
export const searchRateLimit = createRateLimit({
  max: 50,
  windowMs: 60 * 1000, // 1 minute
  message: 'Too many search requests, please slow down',
});

/**
 * Rate limiter for email sending endpoints
 */
export const emailRateLimit = createRateLimit({
  max: 5,
  windowMs: 60 * 60 * 1000, // 1 hour
  message: 'Too many email requests, please try again later',
});

/**
 * Global rate limiter for all endpoints
 * Should be applied before specific rate limiters
 */
export const globalRateLimit = createRateLimit({
  max: parseInt(process.env.RATE_LIMIT_MAX || '1000', 10),
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 minutes
  message: 'Too many requests from this IP, please try again later',
});

export default {
  createRateLimit,
  createUserRateLimit,
  createPathRateLimit,
  createEndpointRateLimit,
  strictRateLimit,
  apiRateLimit,
  generalRateLimit,
  loginRateLimit,
  registerRateLimit,
  passwordResetRateLimit,
  uploadRateLimit,
  searchRateLimit,
  emailRateLimit,
  globalRateLimit,
  MemoryStore,
};
