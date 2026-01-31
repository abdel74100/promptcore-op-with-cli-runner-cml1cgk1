import express, { Request, Response } from 'express';
import {
  rateLimiter,
  createRateLimiter,
  RateLimitStrategy,
  RateLimitStore,
} from '../middleware/rateLimit';
import { asyncHandler } from '../middleware/errorHandler';

const router = express.Router();

/**
 * Example 1: Using default rate limiter (global)
 * Limits all routes to 100 requests per 15 minutes per IP
 */
router.use(rateLimiter());

/**
 * Example 2: Custom rate limiter for authentication endpoints
 * Stricter limits for login/signup to prevent brute force attacks
 */
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 5, // 5 attempts per window
  message: 'Too many authentication attempts, please try again later',
  keyGenerator: (req) => {
    // Rate limit by IP and username combination
    const username = req.body.username || req.body.email || 'unknown';
    return `auth:${req.ip}:${username}`;
  },
  skipSuccessfulRequests: true, // Only count failed attempts
});

router.post('/auth/login', authLimiter, asyncHandler(async (req: Request, res: Response) => {
  // Login logic here
  res.json({ status: 'success', message: 'Login successful' });
}));

router.post('/auth/register', authLimiter, asyncHandler(async (req: Request, res: Response) => {
  // Registration logic here
  res.json({ status: 'success', message: 'Registration successful' });
}));

/**
 * Example 3: API endpoints with different limits
 * Higher limits for authenticated users
 */
const apiLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 60, // 60 requests per minute
  strategy: RateLimitStrategy.SLIDING_WINDOW,
  message: 'API rate limit exceeded',
  keyGenerator: (req) => {
    // Rate limit by user ID if authenticated, otherwise by IP
    const userId = (req as any).user?.id;
    return userId ? `api:user:${userId}` : `api:ip:${req.ip}`;
  },
});

router.get('/api/products', apiLimiter, asyncHandler(async (req: Request, res: Response) => {
  // Fetch products logic
  res.json({ status: 'success', data: [] });
}));

router.post('/api/products', apiLimiter, asyncHandler(async (req: Request, res: Response) => {
  // Create product logic
  res.json({ status: 'success', message: 'Product created' });
}));

/**
 * Example 4: Progressive rate limiting
 * Different limits based on request count
 */
const progressiveLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  maxRequests: 100,
  strategy: RateLimitStrategy.SLIDING_WINDOW,
  message: 'Rate limit exceeded',
  onLimitReached: (req, rateLimitInfo) => {
    // Log when rate limit is reached
    console.log(`Rate limit reached for ${rateLimitInfo.key}`, {
      requests: rateLimitInfo.requests,
      limit: rateLimitInfo.limit,
      resetTime: rateLimitInfo.resetTime,
    });
  },
});

router.get('/api/search', progressiveLimiter, asyncHandler(async (req: Request, res: Response) => {
  // Search logic
  res.json({ status: 'success', data: [] });
}));

/**
 * Example 5: Token bucket strategy for burst traffic
 * Allows short bursts but limits sustained traffic
 */
const burstLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 20, // 20 requests per minute
  strategy: RateLimitStrategy.TOKEN_BUCKET,
  message: 'Too many requests in a short period',
  skipFailedRequests: false,
});

router.post('/api/upload', burstLimiter, asyncHandler(async (req: Request, res: Response) => {
  // File upload logic
  res.json({ status: 'success', message: 'File uploaded' });
}));

/**
 * Example 6: Custom store implementation (Redis example structure)
 * In production, you would implement this with actual Redis
 */
class CustomRateLimitStore implements RateLimitStore {
  private store: Map<string, { requests: number[]; resetTime: number }> = new Map();

  async increment(key: string, windowMs: number): Promise<{ count: number; resetTime: number }> {
    const now = Date.now();
    const resetTime = now + windowMs;

    let record = this.store.get(key);
    if (!record || record.resetTime <= now) {
      record = { requests: [], resetTime };
      this.store.set(key, record);
    }

    record.requests.push(now);

    return {
      count: record.requests.length,
      resetTime: record.resetTime,
    };
  }

  async decrement(key: string): Promise<void> {
    const record = this.store.get(key);
    if (record && record.requests.length > 0) {
      record.requests.pop();
    }
  }

  async reset(key: string): Promise<void> {
    this.store.delete(key);
  }

  async get(key: string): Promise<{ count: number; resetTime: number } | null> {
    const record = this.store.get(key);
    if (!record || record.resetTime <= Date.now()) {
      return null;
    }
    return {
      count: record.requests.length,
      resetTime: record.resetTime,
    };
  }
}

const customStoreLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 100,
  store: new CustomRateLimitStore(),
});

router.get('/api/custom', customStoreLimiter, asyncHandler(async (req: Request, res: Response) => {
  res.json({ status: 'success', message: 'Custom store rate limiting' });
}));

/**
 * Example 7: Conditional rate limiting
 * Skip rate limiting for admin users
 */
const conditionalLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 30,
  skip: (req) => {
    // Skip rate limiting for admin users
    const user = (req as any).user;
    return user?.role === 'admin';
  },
});

router.get('/api/analytics', conditionalLimiter, asyncHandler(async (req: Request, res: Response) => {
  // Analytics logic
  res.json({ status: 'success', data: {} });
}));

/**
 * Example 8: Multiple rate limiters for the same endpoint
 * Combine global and specific limits
 */
const globalLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 100,
  message: 'Global rate limit exceeded',
});

const ipLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 10,
  keyGenerator: (req) => `ip:${req.ip}`,
  message: 'IP rate limit exceeded',
});

router.get(
  '/api/sensitive',
  globalLimiter,
  ipLimiter,
  asyncHandler(async (req: Request, res: Response) => {
    res.json({ status: 'success', message: 'Sensitive data' });
  })
);

/**
 * Example 9: Cost-based rate limiting
 * Different operations have different costs
 */
const costBasedLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 100,
  keyGenerator: (req) => {
    const userId = (req as any).user?.id || req.ip;
    return `cost:${userId}`;
  },
  handler: (req, res) => {
    res.status(429).json({
      status: 'error',
      message: 'API quota exceeded',
      code: 'QUOTA_EXCEEDED',
      details: {
        quotaUsed: res.getHeader('X-RateLimit-Remaining'),
        quotaLimit: res.getHeader('X-RateLimit-Limit'),
        resetTime: res.getHeader('X-RateLimit-Reset'),
      },
    });
  },
});

router.get('/api/light-operation', costBasedLimiter, asyncHandler(async (req: Request, res: Response) => {
  // Light operation (costs 1 credit)
  res.json({ status: 'success', cost: 1 });
}));

router.post('/api/heavy-operation', costBasedLimiter, asyncHandler(async (req: Request, res: Response) => {
  // Heavy operation (could implement custom cost calculation)
  res.json({ status: 'success', cost: 10 });
}));

/**
 * Example 10: Rate limiting with retry-after header
 * Provides client with information on when to retry
 */
const retryAfterLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    const resetTime = parseInt(res.getHeader('X-RateLimit-Reset') as string, 10);
    const retryAfter = Math.ceil((resetTime - Date.now()) / 1000);
    
    res.status(429)
      .header('Retry-After', retryAfter.toString())
      .json({
        status: 'error',
        message: 'Rate limit exceeded',
        code: 'RATE_LIMIT_EXCEEDED',
        retryAfter,
      });
  },
});

router.post('/api/webhook', retryAfterLimiter, asyncHandler(async (req: Request, res: Response) => {
  // Webhook logic
  res.json({ status: 'success', message: 'Webhook processed' });
}));

export default router;
