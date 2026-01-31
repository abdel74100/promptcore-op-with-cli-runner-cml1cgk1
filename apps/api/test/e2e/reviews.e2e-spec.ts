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
  ProductStatus,
  VendorStatus,
  OrderStatus,
  PaymentStatus,
  ReviewStatus,
} from '@prisma/client';

describe('Reviews Endpoints (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let customerToken: string;
  let vendorToken: string;
  let adminToken: string;
  let customerId: string;
  let vendorId: string;
  let productId: string;
  let orderId: string;
  let reviewId: string;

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

    const customer = await prisma.user.create({
      data: {
        email: 'review-customer@example.com',
        password: hashedPassword,
        firstName: 'Test',
        lastName: 'Customer',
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
    customerId = customer.id;

    const vendorUser = await prisma.user.create({
      data: {
        email: 'review-vendor@example.com',
        password: hashedPassword,
        firstName: 'Test',
        lastName: 'Vendor',
        role: UserRole.VENDOR,
        status: UserStatus.ACTIVE,
        emailVerified: true,
      },
    });

    const vendor = await prisma.vendor.create({
      data: {
        userId: vendorUser.id,
        businessName: 'Review Test Store',
        slug: 'review-test-store',
        contactEmail: 'review-vendor@example.com',
        status: VendorStatus.ACTIVE,
        commissionRate: 10,
      },
    });
    vendorId = vendor.id;

    const admin = await prisma.user.create({
      data: {
        email: 'review-admin@example.com',
        password: hashedPassword,
        firstName: 'Test',
        lastName: 'Admin',
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        emailVerified: true,
      },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Review Test Category',
        slug: 'review-test-category',
      },
    });

    const product = await prisma.product.create({
      data: {
        vendorId: vendor.id,
        categoryId: category.id,
        name: 'Reviewable Product',
        slug: 'reviewable-product',
        description: 'A product for review testing',
        price: 99.99,
        stock: 100,
        status: ProductStatus.ACTIVE,
        sku: 'REVIEW-001',
        thumbnail: 'https://example.com/product.jpg',
      },
    });
    productId = product.id;

    const order = await prisma.order.create({
      data: {
        userId: customer.id,
        orderNumber: 'ORD-REVIEW-001',
        status: OrderStatus.DELIVERED,
        paymentStatus: PaymentStatus.PAID,
        paymentMethod: 'STRIPE',
        subtotal: 99.99,
        shippingCost: 10.0,
        taxAmount: 10.0,
        total: 119.99,
        shippingAddress: {
          firstName: 'Test',
          lastName: 'Customer',
          addressLine1: '123 Test St',
          city: 'Test City',
          state: 'TS',
          postalCode: '12345',
          country: 'USA',
          phone: '+1234567890',
        },
        billingAddress: {
          firstName: 'Test',
          lastName: 'Customer',
          addressLine1: '123 Test St',
          city: 'Test City',
          state: 'TS',
          postalCode: '12345',
          country: 'USA',
          phone: '+1234567890',
        },
        items: {
          create: {
            productId: product.id,
            vendorId: vendor.id,
            quantity: 1,
            price: 99.99,
            subtotal: 99.99,
            productSnapshot: {
              name: 'Reviewable Product',
              sku: 'REVIEW-001',
            },
          },
        },
      },
    });
    orderId = order.id;

    const customerLoginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'review-customer@example.com',
        password: 'Password123!',
      });
    customerToken = customerLoginResponse.body.accessToken;

    const vendorLoginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'review-vendor@example.com',
        password: 'Password123!',
      });
    vendorToken = vendorLoginResponse.body.accessToken;

    const adminLoginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'review-admin@example.com',
        password: 'Password123!',
      });
    adminToken = adminLoginResponse.body.accessToken;
  }

  async function cleanupTestData() {
    await prisma.reviewHelpful.deleteMany({});
    await prisma.review.deleteMany({});
    await prisma.orderItem.deleteMany({});
    await prisma.order.deleteMany({});
    await prisma.product.deleteMany({});
    await prisma.category.deleteMany({});
    await prisma.vendor.deleteMany({});
    await prisma.userProfile.deleteMany({});
    await prisma.user.deleteMany({
      where: {
        email: { contains: 'review-' },
      },
    });
  }

  describe('POST /api/v1/reviews', () => {
    it('should create a product review', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/reviews')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId,
          orderId,
          rating: 5,
          title: 'Excellent product!',
          comment: 'This product exceeded my expectations.',
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.rating).toBe(5);
      expect(response.body.title).toBe('Excellent product!');
      expect(response.body.status).toBe(ReviewStatus.PENDING);
      reviewId = response.body.id;
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/reviews')
        .send({
          productId,
          rating: 5,
          title: 'Test',
          comment: 'Test',
        })
        .expect(401);
    });

    it('should fail with invalid rating', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/reviews')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId,
          rating: 6,
          title: 'Test',
          comment: 'Test',
        })
        .expect(400);
    });

    it('should fail with missing required fields', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/reviews')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId,
          rating: 5,
        })
        .expect(400);
    });
  });

  describe('GET /api/v1/reviews', () => {
    it('should get all reviews with pagination', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/reviews')
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('page');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should filter reviews by rating', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/reviews')
        .query({ minRating: 4 })
        .expect(200);

      expect(response.body.data.every((r: any) => r.rating >= 4)).toBe(true);
    });

    it('should filter reviews by status', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/reviews')
        .query({ status: ReviewStatus.PENDING })
        .expect(200);

      expect(response.body.data.every((r: any) => r.status === ReviewStatus.PENDING)).toBe(true);
    });
  });

  describe('GET /api/v1/reviews/product/:productId', () => {
    it('should get reviews for a specific product', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/reviews/product/${productId}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data.every((r: any) => r.productId === productId)).toBe(true);
    });

    it('should return empty array for product with no reviews', async () => {
      const newProduct = await prisma.product.create({
        data: {
          vendorId,
          categoryId: (await prisma.category.findFirst())!.id,
          name: 'No Reviews Product',
          slug: 'no-reviews-product',
          description: 'Product without reviews',
          price: 50.0,
          stock: 10,
          status: ProductStatus.ACTIVE,
          sku: 'NO-REV-001',
        },
      });

      const response = await request(app.getHttpServer())
        .get(`/api/v1/reviews/product/${newProduct.id}`)
        .expect(200);

      expect(response.body.data).toEqual([]);
    });
  });

  describe('GET /api/v1/reviews/product/:productId/stats', () => {
    it('should get review statistics for a product', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/reviews/product/${productId}/stats`)
        .expect(200);

      expect(response.body).toHaveProperty('averageRating');
      expect(response.body).toHaveProperty('totalReviews');
      expect(response.body).toHaveProperty('ratingDistribution');
    });
  });

  describe('GET /api/v1/reviews/vendor/:vendorId', () => {
    it('should get reviews for a vendor', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/reviews/vendor/${vendorId}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });

  describe('GET /api/v1/reviews/user/my-reviews', () => {
    it('should get current user reviews', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/reviews/user/my-reviews')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/reviews/user/my-reviews')
        .expect(401);
    });
  });

  describe('GET /api/v1/reviews/:id', () => {
    it('should get review by ID', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/reviews/${reviewId}`)
        .expect(200);

      expect(response.body.id).toBe(reviewId);
      expect(response.body).toHaveProperty('rating');
      expect(response.body).toHaveProperty('title');
    });

    it('should fail with invalid ID', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/reviews/invalid-id')
        .expect(400);
    });
  });

  describe('PATCH /api/v1/reviews/:id', () => {
    it('should update own review', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          rating: 4,
          title: 'Updated Review Title',
          comment: 'Updated comment',
        })
        .expect(200);

      expect(response.body.rating).toBe(4);
      expect(response.body.title).toBe('Updated Review Title');
    });

    it('should fail when updating another user review', async () => {
      await request(app.getHttpServer())
        .patch(`/api/v1/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          rating: 3,
        })
        .expect(403);
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .patch(`/api/v1/reviews/${reviewId}`)
        .send({
          rating: 3,
        })
        .expect(401);
    });
  });

  describe('POST /api/v1/reviews/:id/helpful', () => {
    it('should mark review as helpful', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/reviews/${reviewId}/helpful`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('helpfulCount');
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .post(`/api/v1/reviews/${reviewId}/helpful`)
        .expect(401);
    });
  });

  describe('DELETE /api/v1/reviews/:id/helpful', () => {
    it('should unmark review as helpful', async () => {
      const response = await request(app.getHttpServer())
        .delete(`/api/v1/reviews/${reviewId}/helpful`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('helpfulCount');
    });
  });

  describe('POST /api/v1/reviews/:id/moderate', () => {
    it('should moderate review as admin', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/reviews/${reviewId}/moderate`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: ReviewStatus.APPROVED,
          moderationNote: 'Approved by admin',
        })
        .expect(200);

      expect(response.body.status).toBe(ReviewStatus.APPROVED);
    });

    it('should fail as non-admin', async () => {
      await request(app.getHttpServer())
        .post(`/api/v1/reviews/${reviewId}/moderate`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          status: ReviewStatus.APPROVED,
        })
        .expect(403);
    });

    it('should reject review with reason', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/reviews/${reviewId}/moderate`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: ReviewStatus.REJECTED,
          moderationNote: 'Inappropriate content',
        })
        .expect(200);

      expect(response.body.status).toBe(ReviewStatus.REJECTED);
    });
  });

  describe('GET /api/v1/reviews/pending/moderation', () => {
    it('should get pending reviews as admin', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/reviews/pending/moderation')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should fail as non-admin', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/reviews/pending/moderation')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403);
    });
  });

  describe('DELETE /api/v1/reviews/:id', () => {
    it('should delete own review', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(204);

      const deletedReview = await prisma.review.findUnique({
        where: { id: reviewId },
      });
      expect(deletedReview).toBeNull();
    });

    it('should fail when deleting another user review', async () => {
      const newReview = await prisma.review.create({
        data: {
          userId: customerId,
          productId,
          orderId,
          rating: 4,
          title: 'Another review',
          comment: 'Another comment',
          status: ReviewStatus.APPROVED,
        },
      });

      await request(app.getHttpServer())
        .delete(`/api/v1/reviews/${newReview.id}`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .expect(403);
    });
  });
});
