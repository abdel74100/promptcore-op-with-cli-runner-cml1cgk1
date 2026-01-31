import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { PrismaService } from '@/prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { UserRole, UserStatus } from '@prisma/client';

/**
 * Create a test application instance with proper configuration
 */
export async function createTestApp(moduleMetadata: any): Promise<INestApplication> {
  const moduleFixture: TestingModule = await Test.createTestingModule(moduleMetadata).compile();

  const app = moduleFixture.createNestApplication<NestFastifyApplication>(
    new FastifyAdapter(),
  );

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  await app.init();
  await app.getHttpAdapter().getInstance().ready();

  return app;
}

/**
 * Clean up database between tests
 */
export async function cleanDatabase(prisma: PrismaService): Promise<void> {
  const tables = [
    'refresh_token',
    'cart_item',
    'cart',
    'order_item',
    'order',
    'review',
    'product_image',
    'product_variant',
    'product',
    'category',
    'vendor_payout',
    'vendor_profile',
    'user_profile',
    'user',
    'address',
  ];

  for (const table of tables) {
    try {
      await prisma.$executeRawUnsafe(`TRUNCATE TABLE "${table}" CASCADE;`);
    } catch (error) {
      // Table might not exist or be empty
      console.warn(`Could not truncate table ${table}:`, error);
    }
  }
}

/**
 * Create a test user with specified role
 */
export async function createTestUser(
  prisma: PrismaService,
  overrides: Partial<{
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    status: UserStatus;
    emailVerified: boolean;
  }> = {},
) {
  const defaultPassword = 'Test123!@#';
  const hashedPassword = await bcrypt.hash(overrides.password || defaultPassword, 10);

  const user = await prisma.user.create({
    data: {
      email: overrides.email || `test-${Date.now()}@example.com`,
      password: hashedPassword,
      firstName: overrides.firstName || 'Test',
      lastName: overrides.lastName || 'User',
      role: overrides.role || UserRole.CUSTOMER,
      status: overrides.status || UserStatus.ACTIVE,
      emailVerified: overrides.emailVerified ?? true,
      profile: {
        create: {
          newsletter: true,
          notifications: true,
        },
      },
    },
    include: {
      profile: true,
    },
  });

  return {
    ...user,
    plainPassword: overrides.password || defaultPassword,
  };
}

/**
 * Create a test vendor user with vendor profile
 */
export async function createTestVendor(
  prisma: PrismaService,
  overrides: Partial<{
    email: string;
    password: string;
    businessName: string;
    businessEmail: string;
  }> = {},
) {
  const user = await createTestUser(prisma, {
    ...overrides,
    role: UserRole.VENDOR,
  });

  const vendorProfile = await prisma.vendorProfile.create({
    data: {
      userId: user.id,
      businessName: overrides.businessName || 'Test Business',
      businessEmail: overrides.businessEmail || user.email,
      businessPhone: '+1234567890',
      businessAddress: '123 Test St',
      businessDescription: 'Test business description',
      verified: true,
      stripeAccountId: `acct_test_${Date.now()}`,
    },
  });

  return {
    ...user,
    vendorProfile,
  };
}

/**
 * Create a test category
 */
export async function createTestCategory(
  prisma: PrismaService,
  overrides: Partial<{
    name: string;
    slug: string;
    description: string;
    parentId: string;
  }> = {},
) {
  return prisma.category.create({
    data: {
      name: overrides.name || `Test Category ${Date.now()}`,
      slug: overrides.slug || `test-category-${Date.now()}`,
      description: overrides.description || 'Test category description',
      parentId: overrides.parentId || null,
    },
  });
}

/**
 * Create a test product
 */
export async function createTestProduct(
  prisma: PrismaService,
  vendorId: string,
  overrides: Partial<{
    name: string;
    description: string;
    price: number;
    stock: number;
    categoryId: string;
  }> = {},
) {
  const category = overrides.categoryId
    ? await prisma.category.findUnique({ where: { id: overrides.categoryId } })
    : await createTestCategory(prisma);

  return prisma.product.create({
    data: {
      name: overrides.name || `Test Product ${Date.now()}`,
      slug: `test-product-${Date.now()}`,
      description: overrides.description || 'Test product description',
      price: overrides.price || 99.99,
      compareAtPrice: (overrides.price || 99.99) * 1.2,
      stock: overrides.stock ?? 100,
      sku: `SKU-${Date.now()}`,
      vendorId,
      categoryId: category!.id,
      images: {
        create: [
          {
            url: 'https://example.com/image1.jpg',
            altText: 'Test Image 1',
            position: 1,
          },
        ],
      },
    },
    include: {
      images: true,
      category: true,
    },
  });
}

/**
 * Generate JWT tokens for testing
 */
export async function generateTestTokens(app: INestApplication, userId: string) {
  const { JwtService } = await import('@nestjs/jwt');
  const jwtService = app.get(JwtService);

  const accessToken = jwtService.sign(
    { sub: userId },
    { secret: process.env.JWT_SECRET, expiresIn: '15m' },
  );

  const refreshToken = jwtService.sign(
    { sub: userId, type: 'refresh' },
    { secret: process.env.JWT_REFRESH_SECRET, expiresIn: '7d' },
  );

  return { accessToken, refreshToken };
}

/**
 * Create authorization header for tests
 */
export function createAuthHeader(token: string): { authorization: string } {
  return {
    authorization: `Bearer ${token}`,
  };
}

/**
 * Wait for a specific amount of time (useful for async operations)
 */
export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Mock PrismaService for unit tests
 */
export const mockPrismaService = {
  user: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  },
  product: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  },
  category: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  },
  order: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  },
  cart: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  cartItem: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  vendorProfile: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  review: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  refreshToken: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    deleteMany: jest.fn(),
  },
  $executeRawUnsafe: jest.fn(),
  $transaction: jest.fn((callback) => callback(mockPrismaService)),
};

/**
 * Mock ConfigService for unit tests
 */
export const mockConfigService = {
  get: jest.fn((key: string, defaultValue?: any) => {
    const config: Record<string, any> = {
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test_db',
      REDIS_URL: 'redis://localhost:6379',
      JWT_SECRET: 'test-jwt-secret',
      JWT_REFRESH_SECRET: 'test-refresh-secret',
      JWT_EXPIRES_IN: '15m',
      JWT_REFRESH_EXPIRES_IN: '7d',
      FALLBACK_EMAIL_DIR: './.fallback/emails-test',
      FALLBACK_STORAGE_DIR: './.fallback/storage-test',
      FALLBACK_PAYMENTS_DIR: './.fallback/payments-test',
      FALLBACK_QUEUE_DIR: './.fallback/queues-test',
      AWS_REGION: 'us-east-1',
      AWS_S3_BUCKET: 'test-bucket',
      STRIPE_SECRET_KEY: 'sk_test_mock',
      STRIPE_WEBHOOK_SECRET: 'whsec_test_mock',
      PORT: 3000,
      NODE_ENV: 'test',
    };
    return config[key] ?? defaultValue;
  }),
};

/**
 * Mock JwtService for unit tests
 */
export const mockJwtService = {
  sign: jest.fn(() => 'mock-jwt-token'),
  verify: jest.fn(() => ({ sub: 'user-123' })),
  decode: jest.fn(() => ({ sub: 'user-123' })),
};

/**
 * Reset all mock functions
 */
export function resetAllMocks(): void {
  Object.values(mockPrismaService).forEach((model: any) => {
    if (typeof model === 'object') {
      Object.values(model).forEach((method: any) => {
        if (jest.isMockFunction(method)) {
          method.mockReset();
        }
      });
    } else if (jest.isMockFunction(model)) {
      model.mockReset();
    }
  });

  if (jest.isMockFunction(mockConfigService.get)) {
    mockConfigService.get.mockReset();
  }

  Object.values(mockJwtService).forEach((method) => {
    if (jest.isMockFunction(method)) {
      method.mockReset();
    }
  });
}
