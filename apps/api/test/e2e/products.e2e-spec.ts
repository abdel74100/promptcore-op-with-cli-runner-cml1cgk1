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

describe('Products Endpoints (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let vendorToken: string;
  let adminToken: string;
  let customerToken: string;
  let vendorId: string;
  let vendor2Id: string;
  let categoryId: string;
  let productId: string;
  let product2Id: string;
  let variantId: string;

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
        email: 'vendor-products@example.com',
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
        businessName: 'Test Vendor Store',
        slug: 'test-vendor-store-products',
        contactEmail: 'vendor-products@example.com',
        status: VendorStatus.ACTIVE,
        commissionRate: 10,
      },
    });
    vendorId = vendor.id;

    const vendor2User = await prisma.user.create({
      data: {
        email: 'vendor2-products@example.com',
        password: hashedPassword,
        firstName: 'Vendor2',
        lastName: 'User',
        role: UserRole.VENDOR,
        status: UserStatus.ACTIVE,
        emailVerified: true,
      },
    });

    const vendor2 = await prisma.vendor.create({
      data: {
        userId: vendor2User.id,
        businessName: 'Test Vendor Store 2',
        slug: 'test-vendor-store-2-products',
        contactEmail: 'vendor2-products@example.com',
        status: VendorStatus.ACTIVE,
        commissionRate: 15,
      },
    });
    vendor2Id = vendor2.id;

    const adminUser = await prisma.user.create({
      data: {
        email: 'admin-products@example.com',
        password: hashedPassword,
        firstName: 'Admin',
        lastName: 'User',
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        emailVerified: true,
      },
    });

    const customerUser = await prisma.user.create({
      data: {
        email: 'customer-products@example.com',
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

    const category = await prisma.category.create({
      data: {
        name: 'Electronics',
        slug: 'electronics-products-test',
        description: 'Electronic products',
      },
    });
    categoryId = category.id;

    const vendorLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'vendor-products@example.com',
        password: 'Password123!',
      });
    vendorToken = vendorLogin.body.accessToken;

    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'admin-products@example.com',
        password: 'Password123!',
      });
    adminToken = adminLogin.body.accessToken;

    const customerLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'customer-products@example.com',
        password: 'Password123!',
      });
    customerToken = customerLogin.body.accessToken;
  }

  async function cleanupTestData() {
    await prisma.productVariant.deleteMany({});
    await prisma.product.deleteMany({});
    await prisma.category.deleteMany({
      where: { slug: { contains: 'products-test' } },
    });
    await prisma.vendor.deleteMany({});
    await prisma.userProfile.deleteMany({});
    await prisma.user.deleteMany({
      where: { email: { contains: 'products@example.com' } },
    });
  }

  describe('POST /api/v1/products', () => {
    it('should create a product as vendor', async () => {
      const createProductDto = {
        name: 'Test Product',
        slug: 'test-product-1',
        description: 'A test product',
        price: 99.99,
        compareAtPrice: 149.99,
        categoryId,
        stock: 100,
        sku: 'TEST-SKU-001',
        images: [{ url: 'https://example.com/image.jpg', isPrimary: true }],
        tags: ['electronics', 'gadgets'],
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send(createProductDto)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe(createProductDto.name);
      expect(response.body.price).toBe(createProductDto.price);
      expect(response.body.status).toBe(ProductStatus.DRAFT);
      productId = response.body.id;
    });

    it('should fail without authentication', async () => {
      const createProductDto = {
        name: 'Test Product',
        categoryId,
        price: 99.99,
      };

      await request(app.getHttpServer())
        .post('/api/v1/products')
        .send(createProductDto)
        .expect(401);
    });

    it('should fail as customer', async () => {
      const createProductDto = {
        name: 'Test Product',
        categoryId,
        price: 99.99,
      };

      await request(app.getHttpServer())
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(createProductDto)
        .expect(403);
    });

    it('should validate required fields', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({ name: 'Incomplete' })
        .expect(400);
    });
  });

  describe('GET /api/v1/products', () => {
    beforeAll(async () => {
      await prisma.product.create({
        data: {
          vendorId,
          categoryId,
          name: 'Public Product 1',
          slug: 'public-product-1',
          description: 'Public product',
          price: 50.0,
          stock: 100,
          status: ProductStatus.ACTIVE,
          sku: 'PUB-001',
        },
      });

      const prod2 = await prisma.product.create({
        data: {
          vendorId,
          categoryId,
          name: 'Public Product 2',
          slug: 'public-product-2',
          description: 'Another public product',
          price: 75.0,
          stock: 50,
          status: ProductStatus.ACTIVE,
          sku: 'PUB-002',
        },
      });
      product2Id = prod2.id;
    });

    it('should get all products without authentication', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/products')
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('total');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
    });

    it('should filter by category', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/products?categoryId=${categoryId}`)
        .expect(200);

      expect(response.body.data.every(p => p.categoryId === categoryId)).toBe(true);
    });

    it('should filter by price range', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/products?minPrice=40&maxPrice=60')
        .expect(200);

      expect(response.body.data.every(p => p.price >= 40 && p.price <= 60)).toBe(true);
    });

    it('should support pagination', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/products?page=1&limit=1')
        .expect(200);

      expect(response.body.data.length).toBeLessThanOrEqual(1);
      expect(response.body).toHaveProperty('page', 1);
      expect(response.body).toHaveProperty('pageSize', 1);
    });

    it('should search by name', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/products?search=Public Product 1')
        .expect(200);

      expect(response.body.data.length).toBeGreaterThan(0);
    });

    it('should sort products', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/products?sortBy=price&sortOrder=asc')
        .expect(200);

      const prices = response.body.data.map(p => p.price);
      const sorted = [...prices].sort((a, b) => a - b);
      expect(prices).toEqual(sorted);
    });
  });

  describe('GET /api/v1/products/featured', () => {
    it('should get featured products', async () => {
      await prisma.product.update({
        where: { id: product2Id },
        data: { isFeatured: true },
      });

      const response = await request(app.getHttpServer())
        .get('/api/v1/products/featured')
        .expect(200);

      expect(response.body.data.some(p => p.isFeatured === true)).toBe(true);
    });
  });

  describe('GET /api/v1/products/:id', () => {
    it('should get product by ID', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/products/${product2Id}`)
        .expect(200);

      expect(response.body.id).toBe(product2Id);
      expect(response.body).toHaveProperty('name');
      expect(response.body).toHaveProperty('price');
    });

    it('should return 404 for non-existent product', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/products/00000000-0000-0000-0000-000000000000')
        .expect(404);
    });

    it('should return 400 for invalid UUID', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/products/invalid-id')
        .expect(400);
    });
  });

  describe('PUT /api/v1/products/:id', () => {
    it('should update own product as vendor', async () => {
      const updateDto = {
        name: 'Updated Product Name',
        price: 119.99,
      };

      const response = await request(app.getHttpServer())
        .put(`/api/v1/products/${productId}`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .send(updateDto)
        .expect(200);

      expect(response.body.name).toBe(updateDto.name);
      expect(response.body.price).toBe(updateDto.price);
    });

    it('should fail to update another vendor product', async () => {
      await request(app.getHttpServer())
        .put(`/api/v1/products/${product2Id}`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({ name: 'Unauthorized Update' })
        .expect(403);
    });

    it('should allow admin to update any product', async () => {
      const updateDto = {
        name: 'Admin Updated Product',
      };

      const response = await request(app.getHttpServer())
        .put(`/api/v1/products/${product2Id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateDto)
        .expect(200);

      expect(response.body.name).toBe(updateDto.name);
    });
  });

  describe('PATCH /api/v1/products/:id/status', () => {
    it('should update product status', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/products/${productId}`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({ status: ProductStatus.ACTIVE })
        .expect(200);

      expect(response.body.status).toBe(ProductStatus.ACTIVE);
    });
  });

  describe('POST /api/v1/products/:id/variants', () => {
    it('should add variant to product', async () => {
      const variantDto = {
        name: 'Large - Blue',
        sku: 'TEST-SKU-001-LB',
        price: 109.99,
        stock: 50,
        isAvailable: true,
        attributes: { size: 'L', color: 'Blue' },
      };

      const response = await request(app.getHttpServer())
        .post(`/api/v1/products/${productId}/variants`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .send(variantDto)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe(variantDto.name);
      expect(response.body.price).toBe(variantDto.price);
      variantId = response.body.id;
    });

    it('should fail to add variant to another vendor product', async () => {
      const variantDto = {
        name: 'Variant',
        sku: 'VAR-001',
        price: 50,
        stock: 10,
      };

      await request(app.getHttpServer())
        .post(`/api/v1/products/${product2Id}/variants`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .send(variantDto)
        .expect(403);
    });
  });

  describe('GET /api/v1/products/vendor/my-products', () => {
    it('should get vendor own products', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/products/vendor/my-products')
        .set('Authorization', `Bearer ${vendorToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should fail without vendor role', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/products/vendor/my-products')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403);
    });
  });

  describe('DELETE /api/v1/products/:id', () => {
    it('should soft delete own product', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/products/${productId}`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .expect(204);

      const product = await prisma.product.findUnique({
        where: { id: productId },
      });
      expect(product?.deletedAt).toBeTruthy();
    });

    it('should fail to delete another vendor product', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/products/${product2Id}`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .expect(403);
    });
  });
});
