import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import * as bcrypt from 'bcrypt';
import { UserRole, UserStatus } from '@prisma/client';

describe('Categories Endpoints (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminToken: string;
  let vendorToken: string;
  let customerToken: string;
  let categoryId: string;
  let parentCategoryId: string;
  let childCategoryId: string;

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
        email: 'admin-categories@example.com',
        password: hashedPassword,
        firstName: 'Admin',
        lastName: 'User',
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        emailVerified: true,
      },
    });

    const vendorUser = await prisma.user.create({
      data: {
        email: 'vendor-categories@example.com',
        password: hashedPassword,
        firstName: 'Vendor',
        lastName: 'User',
        role: UserRole.VENDOR,
        status: UserStatus.ACTIVE,
        emailVerified: true,
      },
    });

    const customerUser = await prisma.user.create({
      data: {
        email: 'customer-categories@example.com',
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

    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'admin-categories@example.com',
        password: 'Password123!',
      });
    adminToken = adminLogin.body.accessToken;

    const vendorLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'vendor-categories@example.com',
        password: 'Password123!',
      });
    vendorToken = vendorLogin.body.accessToken;

    const customerLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'customer-categories@example.com',
        password: 'Password123!',
      });
    customerToken = customerLogin.body.accessToken;
  }

  async function cleanupTestData() {
    await prisma.product.deleteMany({});
    await prisma.category.deleteMany({
      where: { slug: { contains: 'cat-test' } },
    });
    await prisma.userProfile.deleteMany({});
    await prisma.user.deleteMany({
      where: { email: { contains: 'categories@example.com' } },
    });
  }

  describe('POST /api/v1/categories', () => {
    it('should create a root category as admin', async () => {
      const createDto = {
        name: 'Electronics Test',
        slug: 'electronics-cat-test',
        description: 'Electronic products category',
        isActive: true,
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(createDto)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe(createDto.name);
      expect(response.body.slug).toBe(createDto.slug);
      expect(response.body.isActive).toBe(true);
      expect(response.body.parentId).toBeNull();
      categoryId = response.body.id;
    });

    it('should create a parent category', async () => {
      const createDto = {
        name: 'Fashion Parent',
        slug: 'fashion-parent-cat-test',
        description: 'Fashion parent category',
        isActive: true,
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(createDto)
        .expect(201);

      parentCategoryId = response.body.id;
    });

    it('should create a child category', async () => {
      const createDto = {
        name: 'Laptops',
        slug: 'laptops-cat-test',
        description: 'Laptop computers',
        parentId: categoryId,
        isActive: true,
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(createDto)
        .expect(201);

      expect(response.body.parentId).toBe(categoryId);
      childCategoryId = response.body.id;
    });

    it('should fail without authentication', async () => {
      const createDto = {
        name: 'Test Category',
        slug: 'test-cat',
      };

      await request(app.getHttpServer())
        .post('/api/v1/categories')
        .send(createDto)
        .expect(401);
    });

    it('should fail as customer', async () => {
      const createDto = {
        name: 'Test Category',
        slug: 'test-cat-customer',
      };

      await request(app.getHttpServer())
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(createDto)
        .expect(403);
    });

    it('should fail as vendor', async () => {
      const createDto = {
        name: 'Test Category',
        slug: 'test-cat-vendor',
      };

      await request(app.getHttpServer())
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send(createDto)
        .expect(403);
    });

    it('should fail with duplicate slug', async () => {
      const createDto = {
        name: 'Duplicate Test',
        slug: 'electronics-cat-test',
      };

      await request(app.getHttpServer())
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(createDto)
        .expect(409);
    });

    it('should validate required fields', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'No Slug' })
        .expect(400);
    });
  });

  describe('GET /api/v1/categories/public', () => {
    it('should get all active categories without authentication', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/categories/public')
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('page');
      expect(response.body).toHaveProperty('limit');
    });

    it('should support pagination', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/categories/public?page=1&limit=5')
        .expect(200);

      expect(response.body.page).toBe(1);
      expect(response.body.limit).toBe(5);
      expect(response.body.data.length).toBeLessThanOrEqual(5);
    });

    it('should support search', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/categories/public?search=Electronics')
        .expect(200);

      expect(response.body.data.length).toBeGreaterThan(0);
    });

    it('should filter by parentId', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/categories/public?parentId=${categoryId}`)
        .expect(200);

      response.body.data.forEach((cat) => {
        expect(cat.parentId).toBe(categoryId);
      });
    });
  });

  describe('GET /api/v1/categories/public/tree', () => {
    it('should get category tree without authentication', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/categories/public/tree')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0]).toHaveProperty('children');
    });
  });

  describe('GET /api/v1/categories/public/root', () => {
    it('should get root categories without authentication', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/categories/public/root')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      response.body.forEach((cat) => {
        expect(cat.parentId).toBeNull();
      });
    });
  });

  describe('GET /api/v1/categories/public/:slug', () => {
    it('should get category by slug without authentication', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/categories/public/electronics-cat-test')
        .expect(200);

      expect(response.body.slug).toBe('electronics-cat-test');
      expect(response.body.name).toBe('Electronics Test');
    });

    it('should return 404 for non-existent slug', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/categories/public/non-existent-slug')
        .expect(404);
    });
  });

  describe('GET /api/v1/categories/public/:id/children', () => {
    it('should get category children', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/categories/public/${categoryId}/children`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      response.body.forEach((cat) => {
        expect(cat.parentId).toBe(categoryId);
      });
    });
  });

  describe('GET /api/v1/categories/public/:id/ancestors', () => {
    it('should get category breadcrumb', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/categories/public/${childCategoryId}/ancestors`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
    });
  });

  describe('GET /api/v1/categories (Admin)', () => {
    it('should get all categories as admin', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should filter by isActive', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/categories?isActive=true')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      response.body.data.forEach((cat) => {
        expect(cat.isActive).toBe(true);
      });
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/categories')
        .expect(401);
    });

    it('should fail as customer', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/categories')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403);
    });
  });

  describe('GET /api/v1/categories/tree (Admin)', () => {
    it('should get full category tree as admin', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/categories/tree')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  describe('GET /api/v1/categories/:id (Admin)', () => {
    it('should get category by ID as admin', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/categories/${categoryId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.id).toBe(categoryId);
    });

    it('should return 404 for non-existent ID', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/categories/non-existent-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });
  });

  describe('PUT /api/v1/categories/:id', () => {
    it('should update category as admin', async () => {
      const updateDto = {
        name: 'Electronics Updated',
        description: 'Updated description',
      };

      const response = await request(app.getHttpServer())
        .put(`/api/v1/categories/${categoryId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateDto)
        .expect(200);

      expect(response.body.name).toBe(updateDto.name);
      expect(response.body.description).toBe(updateDto.description);
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .put(`/api/v1/categories/${categoryId}`)
        .send({ name: 'Test' })
        .expect(401);
    });

    it('should fail as customer', async () => {
      await request(app.getHttpServer())
        .put(`/api/v1/categories/${categoryId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ name: 'Test' })
        .expect(403);
    });
  });

  describe('PUT /api/v1/categories/:id/move', () => {
    it('should move category to new parent as admin', async () => {
      const response = await request(app.getHttpServer())
        .put(`/api/v1/categories/${childCategoryId}/move`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ parentId: parentCategoryId })
        .expect(200);

      expect(response.body.parentId).toBe(parentCategoryId);
    });

    it('should fail to move category to itself', async () => {
      await request(app.getHttpServer())
        .put(`/api/v1/categories/${categoryId}/move`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ parentId: categoryId })
        .expect(400);
    });

    it('should fail to move category to its descendant', async () => {
      await request(app.getHttpServer())
        .put(`/api/v1/categories/${parentCategoryId}/move`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ parentId: childCategoryId })
        .expect(400);
    });
  });

  describe('PUT /api/v1/categories/:id/activate', () => {
    it('should activate category as admin', async () => {
      await prisma.category.update({
        where: { id: categoryId },
        data: { isActive: false },
      });

      const response = await request(app.getHttpServer())
        .put(`/api/v1/categories/${categoryId}/activate`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.isActive).toBe(true);
    });
  });

  describe('PUT /api/v1/categories/:id/deactivate', () => {
    it('should deactivate category as admin', async () => {
      const response = await request(app.getHttpServer())
        .put(`/api/v1/categories/${categoryId}/deactivate`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.isActive).toBe(false);
    });
  });

  describe('DELETE /api/v1/categories/:id', () => {
    let deleteCategoryId: string;

    beforeEach(async () => {
      const category = await prisma.category.create({
        data: {
          name: 'To Delete',
          slug: `to-delete-cat-test-${Date.now()}`,
          isActive: true,
        },
      });
      deleteCategoryId = category.id;
    });

    it('should soft delete category as admin', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/categories/${deleteCategoryId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(204);

      const category = await prisma.category.findUnique({
        where: { id: deleteCategoryId },
      });
      expect(category?.deletedAt).not.toBeNull();
    });

    it('should fail to delete category with products', async () => {
      const vendor = await prisma.vendor.findFirst();
      await prisma.product.create({
        data: {
          vendorId: vendor.id,
          categoryId: deleteCategoryId,
          name: 'Test Product',
          slug: `test-prod-${Date.now()}`,
          description: 'Test',
          price: 10.0,
          stock: 10,
          sku: `SKU-${Date.now()}`,
        },
      });

      await request(app.getHttpServer())
        .delete(`/api/v1/categories/${deleteCategoryId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(400);
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/categories/${deleteCategoryId}`)
        .expect(401);
    });

    it('should fail as vendor', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/categories/${deleteCategoryId}`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .expect(403);
    });
  });

  describe('GET /api/v1/categories/:id/descendants (Admin)', () => {
    it('should get all descendants as admin', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/categories/${parentCategoryId}/descendants`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });
  });
});
