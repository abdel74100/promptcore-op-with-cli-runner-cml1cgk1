/**
 * Environment configuration types
 */

export type NodeEnv = 'development' | 'production' | 'test';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface DatabaseConfig {
  url: string;
  host?: string;
  port?: number;
  user?: string;
  password?: string;
  database?: string;
}

export interface RedisConfig {
  host: string;
  port: number;
  password?: string;
  url?: string;
}

export interface JwtConfig {
  secret: string;
  expiresIn: string;
  refreshSecret: string;
  refreshExpiresIn: string;
}

export interface CorsConfig {
  origin: string[];
}

export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

export interface StripeConfig {
  secretKey: string;
  publishableKey?: string;
  webhookSecret?: string;
}

export interface MeilisearchConfig {
  host: string;
  apiKey: string;
}

export interface AwsConfig {
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
  s3Bucket?: string;
}

export interface EmailConfig {
  from: string;
  host?: string;
  port?: number;
  user?: string;
  password?: string;
}

export interface ElasticsearchConfig {
  node: string;
  username?: string;
  password?: string;
}

export interface SessionConfig {
  secret: string;
  maxAge: number;
}

export interface FileUploadConfig {
  maxFileSize: number;
  uploadDir: string;
}

export interface AppUrlsConfig {
  web: string;
  api: string;
  admin: string;
}

export interface EnvironmentConfig {
  nodeEnv: NodeEnv;
  port: number;
  host: string;
  database: DatabaseConfig;
  redis: RedisConfig;
  jwt: JwtConfig;
  cors: CorsConfig;
  rateLimit: RateLimitConfig;
  logLevel: LogLevel;
  stripe?: StripeConfig;
  meilisearch?: MeilisearchConfig;
  aws?: AwsConfig;
  email?: EmailConfig;
  elasticsearch?: ElasticsearchConfig;
  session: SessionConfig;
  fileUpload: FileUploadConfig;
  urls: AppUrlsConfig;
}

export interface ValidationError {
  field: string;
  message: string;
  received?: string;
}

export interface ValidationResult {
  success: boolean;
  errors?: ValidationError[];
  data?: EnvironmentConfig;
}
