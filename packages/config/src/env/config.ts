/**
 * Environment configuration with runtime validation
 */

import { envConfigSchema, type EnvConfig } from './schema';

/**
 * Cached configuration instance
 */
let cachedConfig: EnvConfig | null = null;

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
 * Load and validate environment configuration
 * @throws {ValidationError} If configuration is invalid
 */
export function loadEnvConfig(): EnvConfig {
  if (cachedConfig) {
    return cachedConfig;
  }

  const rawConfig = {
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

  try {
    cachedConfig = envConfigSchema.parse(rawConfig);
    return cachedConfig;
  } catch (error) {
    throw new ValidationError(
      `Configuration validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Get a specific configuration value
 * @param key - Configuration key
 * @returns Configuration value
 */
export function getConfigValue<K extends keyof EnvConfig>(key: K): EnvConfig[K] {
  const config = loadEnvConfig();
  return config[key];
}

/**
 * Check if the application is in production mode
 */
export function isProduction(): boolean {
  return loadEnvConfig().server.nodeEnv === 'production';
}

/**
 * Check if the application is in development mode
 */
export function isDevelopment(): boolean {
  return loadEnvConfig().server.nodeEnv === 'development';
}

/**
 * Check if the application is in test mode
 */
export function isTest(): boolean {
  return loadEnvConfig().server.nodeEnv === 'test';
}

/**
 * Reset cached configuration (useful for testing)
 */
export function resetConfig(): void {
  cachedConfig = null;
}

/**
 * Get database configuration
 */
export function getDatabaseConfig() {
  const config = loadEnvConfig();
  return config.database;
}

/**
 * Get Redis configuration
 */
export function getRedisConfig() {
  const config = loadEnvConfig();
  return config.redis;
}

/**
 * Get Meilisearch configuration
 */
export function getMeilisearchConfig() {
  const config = loadEnvConfig();
  return config.meilisearch;
}

/**
 * Get JWT configuration
 */
export function getJwtConfig() {
  const config = loadEnvConfig();
  return config.jwt;
}

/**
 * Get CORS configuration
 */
export function getCorsConfig() {
  const config = loadEnvConfig();
  return config.cors;
}

/**
 * Get rate limit configuration
 */
export function getRateLimitConfig() {
  const config = loadEnvConfig();
  return config.rateLimit;
}

/**
 * Get AWS configuration
 */
export function getAwsConfig() {
  const config = loadEnvConfig();
  return config.aws;
}

/**
 * Get Stripe configuration
 */
export function getStripeConfig() {
  const config = loadEnvConfig();
  return config.stripe;
}

/**
 * Get email configuration
 */
export function getEmailConfig() {
  const config = loadEnvConfig();
  return config.email;
}

/**
 * Get Elasticsearch configuration
 */
export function getElasticsearchConfig() {
  const config = loadEnvConfig();
  return config.elasticsearch;
}

/**
 * Get session configuration
 */
export function getSessionConfig() {
  const config = loadEnvConfig();
  return config.session;
}

/**
 * Get file upload configuration
 */
export function getUploadConfig() {
  const config = loadEnvConfig();
  return config.upload;
}

/**
 * Get application URLs
 */
export function getAppUrls() {
  const config = loadEnvConfig();
  return config.urls;
}
