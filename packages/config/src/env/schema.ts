/**
 * Environment configuration schema with Zod validation
 */

import { z } from 'zod';

/**
 * Node environment schema
 */
const nodeEnvSchema = z.enum(['development', 'production', 'test']).default('development');

/**
 * Port number schema with validation
 */
const portSchema = z.coerce.number().int().min(1).max(65535);

/**
 * URL schema
 */
const urlSchema = z.string().url();

/**
 * Email schema
 */
const emailSchema = z.string().email();

/**
 * Server configuration schema
 */
export const serverConfigSchema = z.object({
  nodeEnv: nodeEnvSchema,
  port: portSchema.default(3001),
  host: z.string().default('localhost'),
});

/**
 * Database configuration schema
 */
export const databaseConfigSchema = z.object({
  url: z.string().min(1, 'Database URL is required'),
  poolMin: z.coerce.number().int().min(0).default(2),
  poolMax: z.coerce.number().int().min(1).default(10),
});

/**
 * Redis configuration schema
 */
export const redisConfigSchema = z.object({
  host: z.string().default('localhost'),
  port: portSchema.default(6379),
  password: z.string().optional(),
  url: z.string().optional(),
  db: z.coerce.number().int().min(0).max(15).default(0),
  keyPrefix: z.string().default('ecommerce:'),
});

/**
 * JWT configuration schema
 */
export const jwtConfigSchema = z.object({
  secret: z.string().min(32, 'JWT secret must be at least 32 characters'),
  expiresIn: z.string().default('15m'),
  refreshSecret: z.string().min(32, 'JWT refresh secret must be at least 32 characters'),
  refreshExpiresIn: z.string().default('7d'),
});

/**
 * CORS configuration schema
 */
export const corsConfigSchema = z.object({
  origin: z.union([
    z.string(),
    z.array(z.string()),
  ]).transform((val) => typeof val === 'string' ? val.split(',').map(s => s.trim()) : val),
  credentials: z.coerce.boolean().default(true),
  maxAge: z.coerce.number().int().default(86400),
});

/**
 * Rate limiting configuration schema
 */
export const rateLimitConfigSchema = z.object({
  windowMs: z.coerce.number().int().min(1000).default(900000), // 15 minutes
  maxRequests: z.coerce.number().int().min(1).default(100),
  skipSuccessfulRequests: z.coerce.boolean().default(false),
  skipFailedRequests: z.coerce.boolean().default(false),
});

/**
 * Logging configuration schema
 */
export const loggingConfigSchema = z.object({
  level: z.enum(['error', 'warn', 'info', 'http', 'verbose', 'debug', 'silly']).default('info'),
  format: z.enum(['json', 'pretty']).default('json'),
  silent: z.coerce.boolean().default(false),
});

/**
 * AWS configuration schema
 */
export const awsConfigSchema = z.object({
  accessKeyId: z.string().optional(),
  secretAccessKey: z.string().optional(),
  region: z.string().default('eu-west-1'),
  s3Bucket: z.string().optional(),
}).optional();

/**
 * Stripe configuration schema
 */
export const stripeConfigSchema = z.object({
  secretKey: z.string().optional(),
  publishableKey: z.string().optional(),
  webhookSecret: z.string().optional(),
}).optional();

/**
 * Email configuration schema
 */
export const emailConfigSchema = z.object({
  from: emailSchema.default('noreply@orientprive.com'),
  host: z.string().optional(),
  port: portSchema.optional(),
  user: z.string().optional(),
  password: z.string().optional(),
  secure: z.coerce.boolean().default(false),
}).optional();

/**
 * Meilisearch configuration schema
 */
export const meilisearchConfigSchema = z.object({
  host: z.string().default('http://localhost:7700'),
  apiKey: z.string().optional(),
  indexPrefix: z.string().default('ecommerce_'),
}).optional();

/**
 * Elasticsearch configuration schema
 */
export const elasticsearchConfigSchema = z.object({
  node: z.string().optional(),
  username: z.string().optional(),
  password: z.string().optional(),
}).optional();

/**
 * Session configuration schema
 */
export const sessionConfigSchema = z.object({
  secret: z.string().min(32, 'Session secret must be at least 32 characters'),
  maxAge: z.coerce.number().int().min(1000).default(86400000), // 24 hours
  name: z.string().default('sid'),
  resave: z.coerce.boolean().default(false),
  saveUninitialized: z.coerce.boolean().default(false),
});

/**
 * File upload configuration schema
 */
export const uploadConfigSchema = z.object({
  maxFileSize: z.coerce.number().int().min(1024).default(10485760), // 10MB
  allowedMimeTypes: z.array(z.string()).default([
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
  ]),
  uploadDir: z.string().default('./uploads'),
});

/**
 * Application URLs configuration schema
 */
export const urlsConfigSchema = z.object({
  web: urlSchema.default('http://localhost:3000'),
  api: urlSchema.default('http://localhost:3001'),
  admin: urlSchema.default('http://localhost:3002'),
});

/**
 * Complete environment configuration schema
 */
export const envConfigSchema = z.object({
  server: serverConfigSchema,
  database: databaseConfigSchema,
  redis: redisConfigSchema,
  jwt: jwtConfigSchema,
  cors: corsConfigSchema,
  rateLimit: rateLimitConfigSchema,
  logging: loggingConfigSchema,
  aws: awsConfigSchema,
  stripe: stripeConfigSchema,
  email: emailConfigSchema,
  meilisearch: meilisearchConfigSchema,
  elasticsearch: elasticsearchConfigSchema,
  session: sessionConfigSchema,
  upload: uploadConfigSchema,
  urls: urlsConfigSchema,
});

/**
 * Inferred TypeScript type from schema
 */
export type EnvConfig = z.infer<typeof envConfigSchema>;
export type ServerConfig = z.infer<typeof serverConfigSchema>;
export type DatabaseConfig = z.infer<typeof databaseConfigSchema>;
export type RedisConfig = z.infer<typeof redisConfigSchema>;
export type JwtConfig = z.infer<typeof jwtConfigSchema>;
export type CorsConfig = z.infer<typeof corsConfigSchema>;
export type RateLimitConfig = z.infer<typeof rateLimitConfigSchema>;
export type LoggingConfig = z.infer<typeof loggingConfigSchema>;
export type AwsConfig = z.infer<typeof awsConfigSchema>;
export type StripeConfig = z.infer<typeof stripeConfigSchema>;
export type EmailConfig = z.infer<typeof emailConfigSchema>;
export type MeilisearchConfig = z.infer<typeof meilisearchConfigSchema>;
export type ElasticsearchConfig = z.infer<typeof elasticsearchConfigSchema>;
export type SessionConfig = z.infer<typeof sessionConfigSchema>;
export type UploadConfig = z.infer<typeof uploadConfigSchema>;
export type UrlsConfig = z.infer<typeof urlsConfigSchema>;
