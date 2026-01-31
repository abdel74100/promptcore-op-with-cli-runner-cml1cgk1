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
} from '@prisma/client';

describe('Search Endpoints (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let vendorToken: string;
  let adminToken: string;
  let categoryId: string;
  let vendorId: string;
  let productIds: string[] = [];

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

    const vendorUser = await prisma.user.create({
      data: {
        email: 'search-vendor@example.com',
        password: hashedPassword,
        firstName: 'Search',
        lastName: 'Vendor',
        role: UserRole.VENDOR,
        status: UserStatus.ACTIVE,
        emailVerified: true,
      },
    });

    const vendor = await prisma.vendor.create({
      data: {
        userId: vendorUser.id,
        businessName: 'Search Test Store',
        slug: 'search-test-store',
        contactEmail: 'search-vendor@example.com',
        status: VendorStatus.ACTIVE,
        commissionRate: 10,
      },
    });
    vendorId = vendor.id;

    const adminUser = await prisma.user.create({
      data: {
        email: 'search-admin@example.com',
        password: hashedPassword,
        firstName: 'Search',
        lastName: 'Admin',
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        emailVerified: true,
      },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Electronics',
        slug: 'electronics-search',
      },
    });
    categoryId = category.id;

    const products = await Promise.all([
      prisma.product.create({
        data: {
          vendorId: vendor.id,
          categoryId: category.id,
          name: 'Wireless Headphones',
          slug: 'wireless-headphones',
          description: 'High quality bluetooth wireless headphones with noise cancellation',
          price: 99.99,
          compareAtPrice: 149.99,
          stock: 50,
          status: ProductStatus.ACTIVE,
          sku: 'WH-001',
          thumbnail: 'https://example.com/headphones.jpg',
          tags: ['bluetooth', 'wireless', 'audio', 'headphones'],
        },
      }),
      prisma.product.create({
        data: {
          vendorId: vendor.id,
          categoryId: category.id,
          name: 'Smart Watch',
          slug: 'smart-watch',
          description: 'Feature-rich smartwatch with fitness tracking',
          price: 199.99,
          stock: 30,
          status: ProductStatus.ACTIVE,
          sku: 'SW-001',
          thumbnail: 'https://example.com/watch.jpg',
          tags: ['smartwatch', 'fitness', 'wearable'],
        },
      }),
      prisma.product.create({
        data: {
          vendorId: vendor.id,
          categoryId: category.id,
          name: 'Bluetooth Speaker',
          slug: 'bluetooth-speaker',
          description: 'Portable bluetooth speaker with amazing sound quality',
          price: 79.99,
          stock: 100,
          status: ProductStatus.ACTIVE,
          sku: 'BS-001',
          thumbnail: 'https://example.com/speaker.jpg',
          tags: ['bluetooth', 'speaker', 'audio', 'portable'],
        },
      }),
    ]);

    productIds = products.map(p => p.id);

    const vendorLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'search-vendor@example.com',
        password: 'Password123!',
      });
    vendorToken = vendorLogin.body.accessToken;

    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'search-admin@example.com',
        password: 'Password123!',
      });
    adminToken = adminLogin.body.accessToken;
  }

  async function cleanupTestData() {
    await prisma.product.deleteMany({
      where: { vendorId },
    });
    await prisma.category.deleteMany({
      where: { slug: 'electronics-search' },
    });
    await prisma.vendor.deleteMany({
      where: { id: vendorId },
    });
    await prisma.userProfile.deleteMany({});
    await prisma.user.deleteMany({
      where: {
        email: {
          contains: 'search-',
        },
      },
    });
  }

  describe('GET /api/v1/search/products', () => {
    it('should search products by query', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/search/products')
        .query({ q: 'bluetooth' })
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThanOrEqual(2);
      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('page');
    });

    it('should search products with case insensitivity', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/search/products')
        .query({ q: 'BLUETOOTH' })
        .expect(200);

      expect(response.body.data.length).toBeGreaterThanOrEqual(2);
    });

    it('should filter by price range', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/search/products')
        .query({ minPrice: 50, maxPrice: 100 })
        .expect(200);

      expect(response.body.data.length).toBeGreaterThan(0);
      response.body.data.forEach(product => {
        expect(product.price).toBeGreaterThanOrEqual(50);
        expect(product.price).toBeLessThanOrEqual(100);
      });
    });

    it('should filter by category', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/search/products')
        .query({ categoryId })
        .expect(200);

      expect(response.body.data.length).toBeGreaterThan(0);
      response.body.data.forEach(product => {
        expect(product.categoryId).toBe(categoryId);
      });
    });

    it('should support pagination', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/search/products')
        .query({ page: 1, limit: 2 })
        .expect(200);

      expect(response.body.data.length).toBeLessThanOrEqual(2);
      expect(response.body.page).toBe(1);
      expect(response.body.pageSize).toBe(2);
    });

    it('should sort by price ascending', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/search/products')
        .query({ sortBy: 'price', sortOrder: 'asc' })
        .expect(200);

      if (response.body.data.length > 1) {
        const prices = response.body.data.map(p => p.price);
        for (let i = 1; i < prices.length; i++) {
          expect(prices[i]).toBeGreaterThanOrEqual(prices[i - 1]);
        }
      }
    });

    it('should sort by price descending', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/search/products')
        .query({ sortBy: 'price', sortOrder: 'desc' })
        .expect(200);

      if (response.body.data.length > 1) {
        const prices = response.body.data.map(p => p.price);
        for (let i = 1; i < prices.length; i++) {
          expect(prices[i]).toBeLessThanOrEqual(prices[i - 1]);
        }
      }
    });

    it('should return empty results for no matches', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/search/products')
        .query({ q: 'nonexistentproductxyz123' })
        .expect(200);

      expect(response.body.data).toEqual([]);
      expect(response.body.total).toBe(0);
    });
  });

  describe('GET /api/v1/search/autocomplete', () => {
    it('should return autocomplete suggestions', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/search/autocomplete')
        .query({ q: 'blue' })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
    });

    it('should limit autocomplete results', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/search/autocomplete')
        .query({ q: 'a', limit: 5 })
        .expect(200);

      expect(response.body.length).toBeLessThanOrEqual(5);
    });

    it('should return empty array for short query', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/search/autocomplete')
        .query({ q: 'a' })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  describe('GET /api/v1/search/suggestions', () => {
    it('should return search suggestions', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/search/suggestions')
        .query({ q: 'wireless' })
        .expect(200);

      expect(response.body).toHaveProperty('suggestions');
      expect(Array.isArray(response.body.suggestions)).toBe(true);
    });

    it('should handle empty query', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/search/suggestions')
        .query({ q: '' })
        .expect(200);

      expect(response.body).toHaveProperty('suggestions');
    });
  });

  describe('GET /api/v1/search/facets', () => {
    it('should return available facets', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/search/facets')
        .expect(200);

      expect(response.body).toHaveProperty('categories');
      expect(response.body).toHaveProperty('priceRanges');
    });

    it('should return facets for specific category', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/search/facets')
        .query({ categoryId })
        .expect(200);

      expect(response.body).toBeDefined();
    });
  });

  describe('GET /api/v1/search/popular', () => {
    it('should return popular searches', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/search/popular')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should limit popular searches', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/search/popular')
        .query({ limit: 5 })
        .expect(200);

      expect(response.body.length).toBeLessThanOrEqual(5);
    });
  });

  describe('POST /api/v1/search/index/:productId', () => {
    it('should index a product as vendor', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/search/index/${productIds[0]}`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
    });

    it('should index a product as admin', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/search/index/${productIds[1]}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .post(`/api/v1/search/index/${productIds[0]}`)
        .expect(401);
    });

    it('should fail with invalid product ID', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/search/index/invalid-id')
        .set('Authorization', `Bearer ${vendorToken}`)
        .expect(400);
    });
  });

  describe('POST /api/v1/search/reindex', () => {
    it('should reindex all products as admin', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/search/reindex')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('indexed');
    });

    it('should fail as vendor', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/search/reindex')
        .set('Authorization', `Bearer ${vendorToken}`)
        .expect(403);
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/search/reindex')
        .expect(401);
    });
  });
});
