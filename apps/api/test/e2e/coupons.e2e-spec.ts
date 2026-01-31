import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import * as bcrypt from 'bcrypt';
import {
  UserRole,
  UserStatus,
  CouponType,
  DiscountType,
  ProductStatus,
  VendorStatus,
} from '@prisma/client';

describe('Coupons Endpoints (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminToken: string;
  let customerToken: string;
  let adminUserId: string;
  let customerUserId: string;
  let productId: string;
  let categoryId: string;
  let couponId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
    );

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
        transformOptions: {
          enableImplicitConversion: true,
        },
      }),
    );

    prisma = app.get<PrismaService>(PrismaService);

    await app.init();
    await app.getHttpAdapter().getInstance().ready();

    await setupTestData();
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
    await app.close();
  });

  async function setupTestData() {
    const hashedPassword = await bcrypt.hash('Password123!', 10);

    const adminUser = await prisma.user.create({
      data: {
        email: 'admin-coupon@example.com',
        password: hashedPassword,
        firstName: 'Admin',
        lastName: 'User',
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        emailVerified: true,
        profile: {
          create: {
            newsletter: true,
            notifications: true,
          },
        },
      },
    });
    adminUserId = adminUser.id;

    const customerUser = await prisma.user.create({
      data: {
        email: 'customer-coupon@example.com',
        password: hashedPassword,
        firstName: 'Customer',
        lastName: 'User',
        role: UserRole.CUSTOMER,
        status: UserStatus.ACTIVE,
        emailVerified: true,
        profile: {
          create: {
            newsletter: true,
            notifications: true,
          },
        },
      },
    });
    customerUserId = customerUser.id;

    const vendorUser = await prisma.user.create({
      data: {
        email: 'vendor-coupon@example.com',
        password: hashedPassword,
        firstName: 'Vendor',
        lastName: 'User',
        role: UserRole.VENDOR,
        status: UserStatus.ACTIVE,
        emailVerified: true,
      },
    });

    const vendor = await prisma.vendor.create({
      data: {
        userId: vendorUser.id,
        businessName: 'Coupon Test Vendor',
        slug: 'coupon-test-vendor',
        contactEmail: 'vendor-coupon@example.com',
        status: VendorStatus.ACTIVE,
        commissionRate: 10,
      },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Coupon Test Category',
        slug: 'coupon-test-category',
      },
    });
    categoryId = category.id;

    const product = await prisma.product.create({
      data: {
        vendorId: vendor.id,
        categoryId: category.id,
        name: 'Coupon Test Product',
        slug: 'coupon-test-product',
        description: 'Product for coupon testing',
        price: 100.0,
        stock: 100,
        status: ProductStatus.ACTIVE,
        sku: 'COUPON-001',
        thumbnail: 'https://example.com/product.jpg',
      },
    });
    productId = product.id;

    const adminLoginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'admin-coupon@example.com',
        password: 'Password123!',
      });
    adminToken = adminLoginResponse.body.accessToken;

    const customerLoginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'customer-coupon@example.com',
        password: 'Password123!',
      });
    customerToken = customerLoginResponse.body.accessToken;
  }

  async function cleanupTestData() {
    await prisma.couponUsage.deleteMany({});
    await prisma.coupon.deleteMany({});
    await prisma.cartItem.deleteMany({});
    await prisma.cart.deleteMany({});
    await prisma.product.deleteMany({});
    await prisma.category.deleteMany({});
    await prisma.vendor.deleteMany({});
    await prisma.userProfile.deleteMany({});
    await prisma.user.deleteMany({
      where: {
        email: {
          contains: 'coupon',
        },
      },
    });
  }

  describe('POST /api/v1/coupons', () => {
    it('should create a percentage discount coupon as admin', async () => {
      const createCouponDto = {
        code: 'PERCENT10',
        description: '10% off all orders',
        discountType: DiscountType.PERCENTAGE,
        discountValue: 10,
        couponType: CouponType.GENERAL,
        minOrderAmount: 50,
        maxDiscountAmount: 20,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        maxUses: 100,
        maxUsesPerUser: 1,
        isActive: true,
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/coupons')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(createCouponDto)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.code).toBe('PERCENT10');
      expect(response.body.discountType).toBe(DiscountType.PERCENTAGE);
      expect(response.body.discountValue).toBe(10);
      couponId = response.body.id;
    });

    it('should create a fixed amount discount coupon', async () => {
      const createCouponDto = {
        code: 'FIXED20',
        description: '$20 off',
        discountType: DiscountType.FIXED,
        discountValue: 20,
        couponType: CouponType.GENERAL,
        minOrderAmount: 100,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        isActive: true,
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/coupons')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(createCouponDto)
        .expect(201);

      expect(response.body.code).toBe('FIXED20');
      expect(response.body.discountType).toBe(DiscountType.FIXED);
      expect(response.body.discountValue).toBe(20);
    });

    it('should create a product-specific coupon', async () => {
      const createCouponDto = {
        code: 'PRODUCT15',
        description: '15% off specific product',
        discountType: DiscountType.PERCENTAGE,
        discountValue: 15,
        couponType: CouponType.PRODUCT_SPECIFIC,
        applicableProducts: [productId],
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        isActive: true,
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/coupons')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(createCouponDto)
        .expect(201);

      expect(response.body.couponType).toBe(CouponType.PRODUCT_SPECIFIC);
    });

    it('should create a category-specific coupon', async () => {
      const createCouponDto = {
        code: 'CATEGORY25',
        description: '25% off category',
        discountType: DiscountType.PERCENTAGE,
        discountValue: 25,
        couponType: CouponType.CATEGORY_SPECIFIC,
        applicableCategories: [categoryId],
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        isActive: true,
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/coupons')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(createCouponDto)
        .expect(201);

      expect(response.body.couponType).toBe(CouponType.CATEGORY_SPECIFIC);
    });

    it('should fail when customer tries to create coupon', async () => {
      const createCouponDto = {
        code: 'FAIL',
        description: 'Should fail',
        discountType: DiscountType.PERCENTAGE,
        discountValue: 10,
        couponType: CouponType.GENERAL,
        isActive: true,
      };

      await request(app.getHttpServer())
        .post('/api/v1/coupons')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(createCouponDto)
        .expect(403);
    });

    it('should fail with duplicate coupon code', async () => {
      const createCouponDto = {
        code: 'PERCENT10',
        description: 'Duplicate code',
        discountType: DiscountType.PERCENTAGE,
        discountValue: 10,
        couponType: CouponType.GENERAL,
        isActive: true,
      };

      await request(app.getHttpServer())
        .post('/api/v1/coupons')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(createCouponDto)
        .expect(400);
    });
  });

  describe('GET /api/v1/coupons', () => {
    it('should get all coupons as admin', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/coupons')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('total');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should fail when customer tries to list all coupons', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/coupons')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403);
    });
  });

  describe('GET /api/v1/coupons/active', () => {
    it('should get active coupons as customer', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/coupons/active')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      response.body.forEach((coupon: any) => {
        expect(coupon.isActive).toBe(true);
      });
    });
  });

  describe('GET /api/v1/coupons/:id', () => {
    it('should get coupon by ID as admin', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/coupons/${couponId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.id).toBe(couponId);
      expect(response.body.code).toBe('PERCENT10');
    });
  });

  describe('GET /api/v1/coupons/code/:code', () => {
    it('should get coupon by code', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/coupons/code/PERCENT10')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body.code).toBe('PERCENT10');
    });

    it('should fail with non-existent code', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/coupons/code/NONEXISTENT')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(404);
    });
  });

  describe('POST /api/v1/coupons/validate', () => {
    beforeEach(async () => {
      await prisma.cartItem.create({
        data: {
          userId: customerUserId,
          productId,
          quantity: 2,
          price: 100.0,
        },
      });
    });

    afterEach(async () => {
      await prisma.cartItem.deleteMany({
        where: { userId: customerUserId },
      });
    });

    it('should validate coupon successfully', async () => {
      const validateDto = {
        code: 'PERCENT10',
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/coupons/validate')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validateDto)
        .expect(200);

      expect(response.body).toHaveProperty('isValid');
      expect(response.body.isValid).toBe(true);
      expect(response.body).toHaveProperty('discountAmount');
    });

    it('should fail validation for inactive coupon', async () => {
      await prisma.coupon.update({
        where: { code: 'PERCENT10' },
        data: { isActive: false },
      });

      const validateDto = {
        code: 'PERCENT10',
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/coupons/validate')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validateDto)
        .expect(200);

      expect(response.body.isValid).toBe(false);

      await prisma.coupon.update({
        where: { code: 'PERCENT10' },
        data: { isActive: true },
      });
    });
  });

  describe('PUT /api/v1/coupons/:id', () => {
    it('should update coupon as admin', async () => {
      const updateDto = {
        description: 'Updated description',
        discountValue: 15,
      };

      const response = await request(app.getHttpServer())
        .put(`/api/v1/coupons/${couponId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateDto)
        .expect(200);

      expect(response.body.description).toBe('Updated description');
      expect(response.body.discountValue).toBe(15);
    });
  });

  describe('POST /api/v1/coupons/:id/deactivate', () => {
    it('should deactivate coupon', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/coupons/${couponId}/deactivate`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.isActive).toBe(false);
    });
  });

  describe('POST /api/v1/coupons/:id/activate', () => {
    it('should activate coupon', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/coupons/${couponId}/activate`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.isActive).toBe(true);
    });
  });

  describe('GET /api/v1/coupons/:id/usage-stats', () => {
    it('should get usage statistics', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/coupons/${couponId}/usage-stats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('totalUses');
      expect(response.body).toHaveProperty('uniqueUsers');
      expect(response.body).toHaveProperty('totalDiscountGiven');
    });
  });

  describe('DELETE /api/v1/coupons/:id', () => {
    it('should delete coupon', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/coupons/${couponId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(204);

      await request(app.getHttpServer())
        .get(`/api/v1/coupons/${couponId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });
  });
});
