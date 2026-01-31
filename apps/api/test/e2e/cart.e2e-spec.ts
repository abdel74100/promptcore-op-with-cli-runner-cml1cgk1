import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import * as bcrypt from 'bcrypt';
import { UserRole, UserStatus, ProductStatus, VendorStatus } from '@prisma/client';

describe('Cart Endpoints (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let customerToken: string;
  let customerId: string;
  let vendorId: string;
  let vendor2Id: string;
  let productId: string;
  let product2Id: string;
  let variantId: string;
  let cartItemId: string;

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
        email: 'cart-customer@example.com',
        password: hashedPassword,
        firstName: 'Cart',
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

    const vendor1User = await prisma.user.create({
      data: {
        email: 'vendor1-cart@example.com',
        password: hashedPassword,
        firstName: 'Vendor',
        lastName: 'One',
        role: UserRole.VENDOR,
        status: UserStatus.ACTIVE,
        emailVerified: true,
      },
    });

    const vendor1 = await prisma.vendor.create({
      data: {
        userId: vendor1User.id,
        businessName: 'Vendor Store 1',
        slug: 'vendor-store-1-cart',
        contactEmail: 'vendor1-cart@example.com',
        status: VendorStatus.ACTIVE,
        commissionRate: 10,
      },
    });
    vendorId = vendor1.id;

    const vendor2User = await prisma.user.create({
      data: {
        email: 'vendor2-cart@example.com',
        password: hashedPassword,
        firstName: 'Vendor',
        lastName: 'Two',
        role: UserRole.VENDOR,
        status: UserStatus.ACTIVE,
        emailVerified: true,
      },
    });

    const vendor2 = await prisma.vendor.create({
      data: {
        userId: vendor2User.id,
        businessName: 'Vendor Store 2',
        slug: 'vendor-store-2-cart',
        contactEmail: 'vendor2-cart@example.com',
        status: VendorStatus.ACTIVE,
        commissionRate: 15,
      },
    });
    vendor2Id = vendor2.id;

    const category = await prisma.category.create({
      data: {
        name: 'Cart Test Category',
        slug: 'cart-test-category',
      },
    });

    const product1 = await prisma.product.create({
      data: {
        vendorId: vendor1.id,
        categoryId: category.id,
        name: 'Cart Product A',
        slug: 'cart-product-a',
        description: 'Product A for cart test',
        price: 50.0,
        stock: 100,
        status: ProductStatus.ACTIVE,
        sku: 'CART-A-001',
      },
    });
    productId = product1.id;

    const variant1 = await prisma.productVariant.create({
      data: {
        productId: product1.id,
        name: 'Large Blue',
        sku: 'CART-A-001-LB',
        price: 55.0,
        stock: 50,
        isAvailable: true,
        attributes: { size: 'L', color: 'Blue' },
      },
    });
    variantId = variant1.id;

    const product2 = await prisma.product.create({
      data: {
        vendorId: vendor2.id,
        categoryId: category.id,
        name: 'Cart Product B',
        slug: 'cart-product-b',
        description: 'Product B for cart test',
        price: 30.0,
        stock: 200,
        status: ProductStatus.ACTIVE,
        sku: 'CART-B-001',
      },
    });
    product2Id = product2.id;

    const customerLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'cart-customer@example.com',
        password: 'Password123!',
      });
    customerToken = customerLogin.body.accessToken;
  }

  async function cleanupTestData() {
    await prisma.cartItem.deleteMany({});
    await prisma.productVariant.deleteMany({});
    await prisma.product.deleteMany({});
    await prisma.category.deleteMany({
      where: { slug: { contains: 'cart-test' } },
    });
    await prisma.vendor.deleteMany({});
    await prisma.userProfile.deleteMany({});
    await prisma.user.deleteMany({
      where: { email: { contains: 'cart@example.com' } },
    });
  }

  describe('GET /api/v1/cart', () => {
    it('should get empty cart for new user', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('vendors');
      expect(response.body.vendors).toEqual([]);
      expect(response.body).toHaveProperty('subtotal');
      expect(response.body).toHaveProperty('total');
      expect(response.body.subtotal).toBe(0);
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/cart')
        .expect(401);
    });
  });

  describe('POST /api/v1/cart/items', () => {
    it('should add product to cart', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/cart/items')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId,
          quantity: 2,
        })
        .expect(201);

      expect(response.body.vendors).toHaveLength(1);
      expect(response.body.vendors[0].items).toHaveLength(1);
      expect(response.body.vendors[0].items[0].quantity).toBe(2);
      expect(response.body.vendors[0].items[0].product.id).toBe(productId);
      
      cartItemId = response.body.vendors[0].items[0].id;
    });

    it('should add product variant to cart', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/cart/items')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId,
          variantId,
          quantity: 1,
        })
        .expect(201);

      expect(response.body.vendors[0].items).toHaveLength(2);
      const variantItem = response.body.vendors[0].items.find(
        (item) => item.variantId === variantId,
      );
      expect(variantItem).toBeDefined();
      expect(variantItem.variant.name).toBe('Large Blue');
    });

    it('should add product from different vendor', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/cart/items')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId: product2Id,
          quantity: 3,
        })
        .expect(201);

      expect(response.body.vendors).toHaveLength(2);
    });

    it('should fail with invalid product ID', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/cart/items')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId: 'invalid-product-id',
          quantity: 1,
        })
        .expect(404);
    });

    it('should fail with insufficient stock', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/cart/items')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId,
          quantity: 1000,
        })
        .expect(400);
    });

    it('should fail with zero quantity', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/cart/items')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId,
          quantity: 0,
        })
        .expect(400);
    });

    it('should fail with negative quantity', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/cart/items')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId,
          quantity: -5,
        })
        .expect(400);
    });

    it('should increase quantity if same item added again', async () => {
      const initialCart = await request(app.getHttpServer())
        .get('/api/v1/cart')
        .set('Authorization', `Bearer ${customerToken}`);

      const vendor1Items = initialCart.body.vendors.find(
        (v) => v.vendor.id === vendorId,
      )?.items || [];
      const existingItem = vendor1Items.find((item) => item.productId === productId && !item.variantId);
      const initialQuantity = existingItem?.quantity || 0;

      const response = await request(app.getHttpServer())
        .post('/api/v1/cart/items')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId,
          quantity: 2,
        })
        .expect(201);

      const updatedVendor = response.body.vendors.find((v) => v.vendor.id === vendorId);
      const updatedItem = updatedVendor.items.find(
        (item) => item.productId === productId && !item.variantId,
      );
      expect(updatedItem.quantity).toBe(initialQuantity + 2);
    });
  });

  describe('GET /api/v1/cart/summary', () => {
    it('should get cart summary', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/cart/summary')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('itemCount');
      expect(response.body).toHaveProperty('totalQuantity');
      expect(response.body).toHaveProperty('subtotal');
      expect(response.body.itemCount).toBeGreaterThan(0);
      expect(response.body.totalQuantity).toBeGreaterThan(0);
    });
  });

  describe('PUT /api/v1/cart/items/:id', () => {
    it('should update cart item quantity', async () => {
      const response = await request(app.getHttpServer())
        .put(`/api/v1/cart/items/${cartItemId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          quantity: 5,
        })
        .expect(200);

      const updatedItem = response.body.vendors
        .flatMap((v) => v.items)
        .find((item) => item.id === cartItemId);
      expect(updatedItem.quantity).toBe(5);
    });

    it('should fail with invalid cart item ID', async () => {
      await request(app.getHttpServer())
        .put('/api/v1/cart/items/invalid-item-id')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          quantity: 1,
        })
        .expect(404);
    });

    it('should fail with insufficient stock', async () => {
      await request(app.getHttpServer())
        .put(`/api/v1/cart/items/${cartItemId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          quantity: 1000,
        })
        .expect(400);
    });

    it('should fail with zero quantity', async () => {
      await request(app.getHttpServer())
        .put(`/api/v1/cart/items/${cartItemId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          quantity: 0,
        })
        .expect(400);
    });
  });

  describe('DELETE /api/v1/cart/items/:id', () => {
    it('should remove item from cart', async () => {
      const response = await request(app.getHttpServer())
        .delete(`/api/v1/cart/items/${cartItemId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      const deletedItem = response.body.vendors
        .flatMap((v) => v.items)
        .find((item) => item.id === cartItemId);
      expect(deletedItem).toBeUndefined();
    });

    it('should fail with invalid cart item ID', async () => {
      await request(app.getHttpServer())
        .delete('/api/v1/cart/items/invalid-item-id')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(404);
    });
  });

  describe('POST /api/v1/cart/validate', () => {
    it('should validate cart successfully', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/cart/validate')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('valid');
      expect(response.body).toHaveProperty('errors');
      expect(response.body).toHaveProperty('warnings');
      expect(Array.isArray(response.body.errors)).toBe(true);
      expect(Array.isArray(response.body.warnings)).toBe(true);
    });

    it('should detect out of stock items', async () => {
      await prisma.product.update({
        where: { id: product2Id },
        data: { stock: 0, status: ProductStatus.OUT_OF_STOCK },
      });

      const response = await request(app.getHttpServer())
        .post('/api/v1/cart/validate')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body.valid).toBe(false);
      expect(response.body.errors.length).toBeGreaterThan(0);

      await prisma.product.update({
        where: { id: product2Id },
        data: { stock: 200, status: ProductStatus.ACTIVE },
      });
    });
  });

  describe('POST /api/v1/cart/sync', () => {
    it('should sync cart with latest product data', async () => {
      const newPrice = 60.0;
      await prisma.product.update({
        where: { id: productId },
        data: { price: newPrice },
      });

      const response = await request(app.getHttpServer())
        .post('/api/v1/cart/sync')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body.vendors).toBeDefined();

      await prisma.product.update({
        where: { id: productId },
        data: { price: 50.0 },
      });
    });
  });

  describe('DELETE /api/v1/cart/vendors/:vendorId', () => {
    beforeEach(async () => {
      await request(app.getHttpServer())
        .post('/api/v1/cart/items')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId,
          quantity: 1,
        });
    });

    it('should clear all items from specific vendor', async () => {
      const response = await request(app.getHttpServer())
        .delete(`/api/v1/cart/vendors/${vendorId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      const vendorCart = response.body.vendors.find((v) => v.vendor.id === vendorId);
      expect(vendorCart).toBeUndefined();
    });

    it('should fail with invalid vendor ID', async () => {
      await request(app.getHttpServer())
        .delete('/api/v1/cart/vendors/invalid-vendor-id')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(404);
    });
  });

  describe('DELETE /api/v1/cart', () => {
    beforeEach(async () => {
      await request(app.getHttpServer())
        .post('/api/v1/cart/items')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId,
          quantity: 1,
        });
    });

    it('should clear entire cart', async () => {
      await request(app.getHttpServer())
        .delete('/api/v1/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(204);

      const response = await request(app.getHttpServer())
        .get('/api/v1/cart')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.body.vendors).toEqual([]);
    });
  });

  describe('POST /api/v1/cart/merge', () => {
    it('should merge guest cart with user cart', async () => {
      const guestCartItems = [
        {
          productId: product2Id,
          quantity: 2,
        },
      ];

      const response = await request(app.getHttpServer())
        .post('/api/v1/cart/merge')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(guestCartItems)
        .expect(200);

      expect(response.body.vendors).toBeDefined();
      const hasProduct2 = response.body.vendors.some((vendor) =>
        vendor.items.some((item) => item.productId === product2Id),
      );
      expect(hasProduct2).toBe(true);
    });

    it('should handle empty guest cart', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/cart/merge')
        .set('Authorization', `Bearer ${customerToken}`)
        .send([])
        .expect(200);

      expect(response.body.vendors).toBeDefined();
    });
  });
});
