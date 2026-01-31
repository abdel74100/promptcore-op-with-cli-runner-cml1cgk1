/**
 * Environment configuration validation utilities
 */

import { z, ZodError } from 'zod';
import { envConfigSchema, type EnvConfig } from './schema';

/**
 * Validation error class
 */
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

/**
 * Validate environment configuration
 * @param rawConfig - Raw configuration object
 * @returns Validated configuration
 * @throws {ValidationError} If validation fails
 */
export function validateConfig(rawConfig: unknown): EnvConfig {
  try {
    return envConfigSchema.parse(rawConfig);
  } catch (error) {
    if (error instanceof ZodError) {
      const messages = error.issues.map((err) => 
        `${err.path.join('.')}: ${err.message}`
      ).join('\n');
      throw new ValidationError(`Configuration validation failed:\n${messages}`);
    }
    throw new ValidationError(
      `Configuration validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Load environment variables into a configuration object
 */
export function loadRawConfig() {
  return {
    server: {
      nodeEnv: process.env.NODE_ENV,
      port: process.env.PORT,
      host: process.env.HOST,
    },
    database: {
      url: process.env.DATABASE_URL,
      poolMin: process.env.DB_POOL_MIN,
      poolMax: process.env.DB_POOL_MAX,
    },
    redis: {
      host: process.env.REDIS_HOST,
      port: process.env.REDIS_PORT,
      password: process.env.REDIS_PASSWORD,
      url: process.env.REDIS_URL,
      db: process.env.REDIS_DB,
      keyPrefix: process.env.REDIS_KEY_PREFIX,
    },
    jwt: {
      secret: process.env.JWT_SECRET,
      expiresIn: process.env.JWT_EXPIRES_IN,
      refreshSecret: process.env.JWT_REFRESH_SECRET,
      refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN,
    },
    cors: {
      origin: process.env.CORS_ORIGIN,
      credentials: process.env.CORS_CREDENTIALS,
      maxAge: process.env.CORS_MAX_AGE,
    },
    rateLimit: {
      windowMs: process.env.RATE_LIMIT_WINDOW_MS,
      maxRequests: process.env.RATE_LIMIT_MAX_REQUESTS,
      skipSuccessfulRequests: process.env.RATE_LIMIT_SKIP_SUCCESSFUL,
      skipFailedRequests: process.env.RATE_LIMIT_SKIP_FAILED,
    },
    logging: {
      level: process.env.LOG_LEVEL,
      format: process.env.LOG_FORMAT,
      silent: process.env.LOG_SILENT,
    },
    aws: process.env.AWS_ACCESS_KEY_ID
      ? {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
          region: process.env.AWS_REGION,
          s3Bucket: process.env.AWS_S3_BUCKET,
        }
      : undefined,
    stripe: process.env.STRIPE_SECRET_KEY
      ? {
          secretKey: process.env.STRIPE_SECRET_KEY,
          publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
          webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
        }
      : undefined,
    email: process.env.SMTP_HOST
      ? {
          from: process.env.EMAIL_FROM,
          host: process.env.SMTP_HOST,
          port: process.env.SMTP_PORT,
          user: process.env.SMTP_USER,
          password: process.env.SMTP_PASSWORD,
          secure: process.env.SMTP_SECURE,
        }
      : undefined,
    meilisearch: process.env.MEILISEARCH_HOST
      ? {
          host: process.env.MEILISEARCH_HOST,
          apiKey: process.env.MEILISEARCH_API_KEY,
          indexPrefix: process.env.MEILISEARCH_INDEX_PREFIX,
        }
      : undefined,
    elasticsearch: process.env.ELASTICSEARCH_NODE
      ? {
          node: process.env.ELASTICSEARCH_NODE,
          username: process.env.ELASTICSEARCH_USERNAME,
          password: process.env.ELASTICSEARCH_PASSWORD,
        }
      : undefined,
    session: {
      secret: process.env.SESSION_SECRET,
      maxAge: process.env.SESSION_MAX_AGE,
      name: process.env.SESSION_NAME,
      resave: process.env.SESSION_RESAVE,
      saveUninitialized: process.env.SESSION_SAVE_UNINITIALIZED,
    },
    upload: {
      maxFileSize: process.env.MAX_FILE_SIZE,
      allowedMimeTypes: process.env.ALLOWED_MIME_TYPES?.split(','),
      uploadDir: process.env.UPLOAD_DIR,
    },
    urls: {
      web: process.env.WEB_URL,
      api: process.env.API_URL,
      admin: process.env.ADMIN_URL,
    },
  };
}

/**
 * Validate that required environment variables are set
 * @throws {ValidationError} If required variables are missing
 */
export function checkRequiredEnvVars(): void {
  const required = [
    'DATABASE_URL',
    'JWT_SECRET',
    'JWT_REFRESH_SECRET',
    'SESSION_SECRET',
  ];

  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new ValidationError(
      `Missing required environment variables: ${missing.join(', ')}`
    );
  }
}

/**
 * Log configuration warnings for recommended but optional variables
 */
export function logConfigWarnings(): void {
  const warnings: string[] = [];

  if (!process.env.REDIS_URL && !process.env.REDIS_HOST) {
    warnings.push('Redis configuration not set - using default localhost:6379');
  }

  if (!process.env.STRIPE_SECRET_KEY) {
    warnings.push('Stripe configuration not set - payment features will not work');
  }

  if (!process.env.SMTP_HOST) {
    warnings.push('SMTP configuration not set - email features will not work');
  }

  if (warnings.length > 0) {
    console.warn('Configuration warnings:');
    warnings.forEach((warning) => console.warn(`  - ${warning}`));
  }
}
