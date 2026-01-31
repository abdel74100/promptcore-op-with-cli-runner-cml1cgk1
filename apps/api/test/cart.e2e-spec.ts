import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { UserRole, ProductStatus, VendorStatus } from '@prisma/client';

describe('CartController (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let authToken: string;
  let userId: string;
  let vendorId: string;
  let productId: string;
  let variantId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();
    prisma = app.get<PrismaService>(PrismaService);

    await setupTestData();
  });

  afterAll(async () => {
    await cleanupTestData();
    await app.close();
  });

  async function setupTestData() {
    const user = await prisma.user.create({
      data: {
        email: 'cart-test@example.com',
        password: '$2b$10$YourHashedPasswordHere',
        firstName: 'Cart',
        lastName: 'Tester',
        role: UserRole.CUSTOMER,
        emailVerified: true,
      },
    });
    userId = user.id;

    const vendorUser = await prisma.user.create({
      data: {
        email: 'vendor-cart@example.com',
        password: '$2b$10$YourHashedPasswordHere',
        firstName: 'Vendor',
        lastName: 'Seller',
        role: UserRole.VENDOR,
        emailVerified: true,
      },
    });

    const vendor = await prisma.vendor.create({
      data: {
        userId: vendorUser.id,
        businessName: 'Test Vendor',
        slug: 'test-vendor-cart',
        contactEmail: 'vendor-cart@example.com',
        status: VendorStatus.ACTIVE,
      },
    });
    vendorId = vendor.id;

    const category = await prisma.category.create({
      data: {
        name: 'Test Category',
        slug: 'test-category-cart',
      },
    });

    const product = await prisma.product.create({
      data: {
        vendorId,
        categoryId: category.id,
        name: 'Test Product',
        slug: 'test-product-cart',
        description: 'A test product',
        price: 99.99,
        compareAtPrice: 129.99,
        stock: 100,
        status: ProductStatus.ACTIVE,
        sku: 'TEST-CART-001',
      },
    });
    productId = product.id;

    const variant = await prisma.productVariant.create({
      data: {
        productId,
        name: 'Large',
        sku: 'TEST-CART-001-L',
        price: 109.99,
        stock: 50,
        isAvailable: true,
      },
    });
    variantId = variant.id;

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'cart-test@example.com',
        password: 'Password123!',
      });

    authToken = loginResponse.body.accessToken;
  }

  async function cleanupTestData() {
    await prisma.cartItem.deleteMany({});
    await prisma.cart.deleteMany({});
    await prisma.productVariant.deleteMany({});
    await prisma.product.deleteMany({});
    await prisma.category.deleteMany({});
    await prisma.vendor.deleteMany({});
    await prisma.user.deleteMany({
      where: {
        email: {
          in: ['cart-test@example.com', 'vendor-cart@example.com'],
        },
      },
    });
  }

  describe('/cart (GET)', () => {
    it('should return empty cart for new user', () => {
      return request(app.getHttpServer())
        .get('/cart')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('vendors');
          expect(res.body.vendors).toHaveLength(0);
          expect(res.body.totalItems).toBe(0);
          expect(res.body.totalQuantity).toBe(0);
          expect(res.body.total).toBe(0);
        });
    });
  });

  describe('/cart/items (POST)', () => {
    it('should add product to cart', () => {
      return request(app.getHttpServer())
        .post('/cart/items')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId,
          quantity: 2,
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.vendors).toHaveLength(1);
          expect(res.body.vendors[0].items).toHaveLength(1);
          expect(res.body.vendors[0].items[0].quantity).toBe(2);
          expect(res.body.totalItems).toBe(1);
          expect(res.body.totalQuantity).toBe(2);
        });
    });

    it('should add product variant to cart', () => {
      return request(app.getHttpServer())
        .post('/cart/items')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId,
          variantId,
          quantity: 1,
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.vendors).toHaveLength(1);
          expect(res.body.vendors[0].items).toHaveLength(2);
        });
    });

    it('should return 404 for non-existent product', () => {
      return request(app.getHttpServer())
        .post('/cart/items')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId: 'non-existent-id',
          quantity: 1,
        })
        .expect(404);
    });

    it('should return 400 for insufficient stock', () => {
      return request(app.getHttpServer())
        .post('/cart/items')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId,
          quantity: 1000,
        })
        .expect(400);
    });

    it('should return 400 for invalid quantity', () => {
      return request(app.getHttpServer())
        .post('/cart/items')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId,
          quantity: 0,
        })
        .expect(400);
    });
  });

  describe('/cart/summary (GET)', () => {
    it('should return cart summary', () => {
      return request(app.getHttpServer())
        .get('/cart/summary')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('itemCount');
          expect(res.body).toHaveProperty('totalQuantity');
          expect(res.body).toHaveProperty('total');
          expect(res.body.itemCount).toBeGreaterThan(0);
        });
    });
  });

  describe('/cart/items/:id (PUT)', () => {
    let cartItemId: string;

    beforeAll(async () => {
      const cart = await prisma.cart.findUnique({
        where: { userId },
        include: { items: true },
      });
      cartItemId = cart.items[0].id;
    });

    it('should update cart item quantity', () => {
      return request(app.getHttpServer())
        .put(`/cart/items/${cartItemId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          quantity: 5,
        })
        .expect(200)
        .expect((res) => {
          const item = res.body.vendors[0].items.find((i) => i.id === cartItemId);
          expect(item.quantity).toBe(5);
        });
    });

    it('should return 404 for non-existent cart item', () => {
      return request(app.getHttpServer())
        .put('/cart/items/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          quantity: 1,
        })
        .expect(404);
    });

    it('should return 400 for insufficient stock', () => {
      return request(app.getHttpServer())
        .put(`/cart/items/${cartItemId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          quantity: 1000,
        })
        .expect(400);
    });
  });

  describe('/cart/validate (POST)', () => {
    it('should validate cart', () => {
      return request(app.getHttpServer())
        .post('/cart/validate')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('valid');
          expect(res.body).toHaveProperty('errors');
          expect(res.body).toHaveProperty('warnings');
          expect(Array.isArray(res.body.errors)).toBe(true);
          expect(Array.isArray(res.body.warnings)).toBe(true);
        });
    });
  });

  describe('/cart/sync (POST)', () => {
    it('should sync cart with latest product data', () => {
      return request(app.getHttpServer())
        .post('/cart/sync')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('vendors');
          expect(res.body).toHaveProperty('totalItems');
        });
    });
  });

  describe('/cart/items/:id (DELETE)', () => {
    let cartItemId: string;

    beforeAll(async () => {
      const cart = await prisma.cart.findUnique({
        where: { userId },
        include: { items: true },
      });
      cartItemId = cart.items[0].id;
    });

    it('should remove item from cart', () => {
      return request(app.getHttpServer())
        .delete(`/cart/items/${cartItemId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
    });

    it('should return 404 for non-existent cart item', () => {
      return request(app.getHttpServer())
        .delete('/cart/items/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });
  });

  describe('/cart/vendors/:vendorId (DELETE)', () => {
    it('should clear vendor cart', () => {
      return request(app.getHttpServer())
        .delete(`/cart/vendors/${vendorId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          const vendor = res.body.vendors.find((v) => v.vendorId === vendorId);
          expect(vendor).toBeUndefined();
        });
    });
  });

  describe('/cart (DELETE)', () => {
    beforeAll(async () => {
      await request(app.getHttpServer())
        .post('/cart/items')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId,
          quantity: 1,
        });
    });

    it('should clear entire cart', () => {
      return request(app.getHttpServer())
        .delete('/cart')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(204);
    });
  });

  describe('/cart/merge (POST)', () => {
    it('should merge guest cart items', () => {
      const guestCartItems = [
        {
          productId,
          quantity: 2,
        },
      ];

      return request(app.getHttpServer())
        .post('/cart/merge')
        .set('Authorization', `Bearer ${authToken}`)
        .send(guestCartItems)
        .expect(200)
        .expect((res) => {
          expect(res.body.vendors).toHaveLength(1);
          expect(res.body.totalItems).toBeGreaterThan(0);
        });
    });
  });
});
