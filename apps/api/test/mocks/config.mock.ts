export const createMockConfigService = () => {
  const mockConfig: Record<string, any> = {
    // Database
    DATABASE_URL: 'postgresql://test:test@localhost:5432/test',

    // JWT
    JWT_SECRET: 'test-jwt-secret-key-for-testing',
    JWT_EXPIRES_IN: '15m',
    JWT_REFRESH_SECRET: 'test-refresh-secret-key-for-testing',
    JWT_REFRESH_EXPIRES_IN: '7d',

    // Redis
    REDIS_HOST: 'localhost',
    REDIS_PORT: 6379,
    REDIS_PASSWORD: '',

    // AWS
    AWS_REGION: 'us-east-1',
    AWS_ACCESS_KEY_ID: 'test-key',
    AWS_SECRET_ACCESS_KEY: 'test-secret',
    AWS_S3_BUCKET: 'test-bucket',

    // Stripe
    STRIPE_SECRET_KEY: 'sk_test_mock',
    STRIPE_WEBHOOK_SECRET: 'whsec_test_mock',
    STRIPE_CONNECT_CLIENT_ID: 'ca_test_mock',

    // Email
    FALLBACK_EMAIL_DIR: './.fallback/emails',
    EMAIL_FROM: 'test@example.com',

    // App
    NODE_ENV: 'test',
    PORT: 3001,
    API_PREFIX: 'api',

    // CORS
    CORS_ORIGINS: 'http://localhost:3000',

    // Rate Limiting
    RATE_LIMIT_TTL: 60,
    RATE_LIMIT_MAX: 100,

    // File Upload
    MAX_FILE_SIZE: 5242880, // 5MB
    UPLOAD_DIR: './uploads',

    // Search
    ELASTICSEARCH_NODE: 'http://localhost:9200',
  };

  return {
    get: jest.fn((key: string, defaultValue?: any) => {
      return mockConfig[key] ?? defaultValue;
    }),
    getOrThrow: jest.fn((key: string) => {
      const value = mockConfig[key];
      if (value === undefined) {
        throw new Error(`Configuration key "${key}" not found`);
      }
      return value;
    }),
  };
};
