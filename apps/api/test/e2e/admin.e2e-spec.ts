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
  VendorStatus,
  ProductStatus,
  OrderStatus,
  PaymentStatus,
} from '@prisma/client';

describe('Admin Endpoints (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminToken: string;
  let adminId: string;
  let vendorId: string;
  let vendorUserId: string;
  let productId: string;
  let customerId: string;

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

    const admin = await prisma.user.create({
      data: {
        email: 'admin-test@example.com',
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
    adminId = admin.id;

    const vendorUser = await prisma.user.create({
      data: {
        email: 'vendor-admin-test@example.com',
        password: hashedPassword,
        firstName: 'Test',
        lastName: 'Vendor',
        role: UserRole.VENDOR,
        status: UserStatus.ACTIVE,
        emailVerified: true,
      },
    });
    vendorUserId = vendorUser.id;

    const vendor = await prisma.vendor.create({
      data: {
        userId: vendorUser.id,
        businessName: 'Test Vendor Store',
        slug: 'test-vendor-admin',
        contactEmail: 'vendor-admin-test@example.com',
        status: VendorStatus.PENDING,
        commissionRate: 10,
      },
    });
    vendorId = vendor.id;

    const customer = await prisma.user.create({
      data: {
        email: 'customer-admin-test@example.com',
        password: hashedPassword,
        firstName: 'Test',
        lastName: 'Customer',
        role: UserRole.CUSTOMER,
        status: UserStatus.ACTIVE,
        emailVerified: true,
      },
    });
    customerId = customer.id;

    const category = await prisma.category.create({
      data: {
        name: 'Admin Test Category',
        slug: 'admin-test-category',
      },
    });

    const product = await prisma.product.create({
      data: {
        vendorId: vendor.id,
        categoryId: category.id,
        name: 'Test Product Admin',
        slug: 'test-product-admin',
        description: 'Test product for admin tests',
        price: 100.0,
        stock: 50,
        status: ProductStatus.PENDING,
        sku: 'TEST-ADMIN-001',
        thumbnail: 'https://example.com/test.jpg',
      },
    });
    productId = product.id;

    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'admin-test@example.com',
        password: 'Password123!',
      });

    adminToken = loginResponse.body.accessToken;
  }

  async function cleanupTestData() {
    await prisma.product.deleteMany({
      where: { slug: { contains: 'admin' } },
    });
    await prisma.category.deleteMany({
      where: { slug: { contains: 'admin' } },
    });
    await prisma.vendor.deleteMany({
      where: { slug: { contains: 'admin' } },
    });
    await prisma.userProfile.deleteMany({});
    await prisma.user.deleteMany({
      where: {
        email: { contains: 'admin-test' },
      },
    });
  }

  describe('GET /api/v1/admin/dashboard/stats', () => {
    it('should get dashboard statistics', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/admin/dashboard/stats')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('totalUsers');
      expect(response.body).toHaveProperty('totalVendors');
      expect(response.body).toHaveProperty('totalProducts');
      expect(response.body).toHaveProperty('totalOrders');
      expect(response.body).toHaveProperty('totalRevenue');
      expect(typeof response.body.totalUsers).toBe('number');
      expect(typeof response.body.totalRevenue).toBe('number');
    });

    it('should fail without admin token', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/admin/dashboard/stats')
        .expect(401);
    });
  });

  describe('GET /api/v1/admin/vendors/pending', () => {
    it('should get pending vendors', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/admin/vendors/pending')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('page');
    });
  });

  describe('POST /api/v1/admin/vendors/:vendorId/approve', () => {
    it('should approve vendor', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/admin/vendors/${vendorId}/approve`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          notes: 'Vendor approved after verification',
        })
        .expect(200);

      expect(response.body).toHaveProperty('id', vendorId);
      expect(response.body.status).toBe(VendorStatus.ACTIVE);
    });
  });

  describe('POST /api/v1/admin/vendors/:vendorId/suspend', () => {
    it('should suspend vendor', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/admin/vendors/${vendorId}/suspend`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          reason: 'Policy violation',
          notes: 'Suspended for review',
        })
        .expect(200);

      expect(response.body).toHaveProperty('id', vendorId);
      expect(response.body.status).toBe(VendorStatus.SUSPENDED);
    });
  });

  describe('PATCH /api/v1/admin/vendors/:vendorId/commission', () => {
    it('should update vendor commission rate', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/admin/vendors/${vendorId}/commission`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          commissionRate: 15,
        })
        .expect(200);

      expect(response.body).toHaveProperty('id', vendorId);
      expect(response.body.commissionRate).toBe(15);
    });

    it('should fail with invalid commission rate', async () => {
      await request(app.getHttpServer())
        .patch(`/api/v1/admin/vendors/${vendorId}/commission`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          commissionRate: 150,
        })
        .expect(400);
    });
  });

  describe('GET /api/v1/admin/products/pending', () => {
    it('should get pending products', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/admin/products/pending')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body).toHaveProperty('total');
    });
  });

  describe('POST /api/v1/admin/products/:productId/approve', () => {
    it('should approve product', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/admin/products/${productId}/approve`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          notes: 'Product meets all requirements',
        })
        .expect(200);

      expect(response.body).toHaveProperty('id', productId);
      expect(response.body.status).toBe(ProductStatus.ACTIVE);
    });
  });

  describe('POST /api/v1/admin/products/:productId/reject', () => {
    it('should reject product', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/admin/products/${productId}/reject`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          reason: 'Inappropriate content',
          notes: 'Contains prohibited items',
        })
        .expect(200);

      expect(response.body).toHaveProperty('id', productId);
      expect(response.body.status).toBe(ProductStatus.REJECTED);
    });
  });

  describe('GET /api/v1/admin/analytics/platform', () => {
    it('should get platform analytics', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/admin/analytics/platform')
        .set('Authorization', `Bearer ${adminToken}`)
        .query({ period: 'month' })
        .expect(200);

      expect(response.body).toHaveProperty('totalRevenue');
      expect(response.body).toHaveProperty('totalOrders');
      expect(response.body).toHaveProperty('activeUsers');
      expect(response.body).toHaveProperty('conversionRate');
    });

    it('should get analytics with date range', async () => {
      const startDate = new Date('2024-01-01').toISOString();
      const endDate = new Date('2024-12-31').toISOString();

      const response = await request(app.getHttpServer())
        .get('/api/v1/admin/analytics/platform')
        .set('Authorization', `Bearer ${adminToken}`)
        .query({ startDate, endDate, period: 'month' })
        .expect(200);

      expect(response.body).toHaveProperty('totalRevenue');
      expect(response.body).toHaveProperty('totalOrders');
    });
  });

  describe('GET /api/v1/admin/analytics/revenue', () => {
    it('should get revenue analytics', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/admin/analytics/revenue')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('totalRevenue');
      expect(response.body).toHaveProperty('platformRevenue');
      expect(response.body).toHaveProperty('vendorRevenue');
      expect(response.body).toHaveProperty('byPaymentMethod');
    });
  });

  describe('GET /api/v1/admin/users', () => {
    it('should get all users', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/admin/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('page');
      expect(response.body).toHaveProperty('pageSize');
    });

    it('should filter users by role', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/admin/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .query({ role: UserRole.VENDOR })
        .expect(200);

      expect(response.body.data).toBeDefined();
      response.body.data.forEach((user: any) => {
        expect(user.role).toBe(UserRole.VENDOR);
      });
    });

    it('should search users by email', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/admin/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .query({ search: 'admin-test' })
        .expect(200);

      expect(response.body.data).toBeDefined();
      expect(response.body.data.length).toBeGreaterThan(0);
    });
  });

  describe('POST /api/v1/admin/users/:userId/suspend', () => {
    it('should suspend user', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/admin/users/${customerId}/suspend`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          reason: 'Suspicious activity',
          notes: 'Under investigation',
        })
        .expect(200);

      expect(response.body).toHaveProperty('id', customerId);
      expect(response.body.status).toBe(UserStatus.SUSPENDED);
    });
  });

  describe('POST /api/v1/admin/users/:userId/activate', () => {
    it('should activate user', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/admin/users/${customerId}/activate`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id', customerId);
      expect(response.body.status).toBe(UserStatus.ACTIVE);
    });
  });

  describe('POST /api/v1/admin/bulk/users/action', () => {
    it('should perform bulk action on users', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/admin/bulk/users/action')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          action: 'suspend',
          userIds: [customerId],
          reason: 'Bulk suspension test',
        })
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('count');
      expect(response.body.count).toBeGreaterThan(0);
    });
  });

  describe('GET /api/v1/admin/reports/sales', () => {
    it('should get sales report', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/admin/reports/sales')
        .set('Authorization', `Bearer ${adminToken}`)
        .query({ period: 'month' })
        .expect(200);

      expect(response.body).toHaveProperty('totalSales');
      expect(response.body).toHaveProperty('salesData');
      expect(Array.isArray(response.body.salesData)).toBe(true);
    });
  });

  describe('Access Control', () => {
    let customerToken: string;

    beforeAll(async () => {
      const loginResponse = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          email: 'customer-admin-test@example.com',
          password: 'Password123!',
        });

      customerToken = loginResponse.body.accessToken;
    });

    it('should deny customer access to admin endpoints', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/admin/dashboard/stats')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403);
    });

    it('should deny customer access to vendor approval', async () => {
      await request(app.getHttpServer())
        .post(`/api/v1/admin/vendors/${vendorId}/approve`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403);
    });

    it('should deny customer access to user management', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/admin/users')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403);
    });
  });
});
