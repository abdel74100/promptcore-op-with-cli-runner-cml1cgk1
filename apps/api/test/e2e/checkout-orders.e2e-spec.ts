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
  PaymentMethod,
} from '@prisma/client';

describe('Checkout and Orders Flow (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let authToken: string;
  let userId: string;
  let vendorId: string;
  let vendor2Id: string;
  let productId: string;
  let product2Id: string;
  let variantId: string;
  let addressId: string;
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

    const user = await prisma.user.create({
      data: {
        email: 'checkout-test@example.com',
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
    userId = user.id;

    const vendorUser1 = await prisma.user.create({
      data: {
        email: 'vendor1-checkout@example.com',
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
        userId: vendorUser1.id,
        businessName: 'Vendor Store 1',
        slug: 'vendor-store-1-checkout',
        contactEmail: 'vendor1-checkout@example.com',
        status: VendorStatus.ACTIVE,
        commissionRate: 10,
      },
    });
    vendorId = vendor1.id;

    const vendorUser2 = await prisma.user.create({
      data: {
        email: 'vendor2-checkout@example.com',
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
        userId: vendorUser2.id,
        businessName: 'Vendor Store 2',
        slug: 'vendor-store-2-checkout',
        contactEmail: 'vendor2-checkout@example.com',
        status: VendorStatus.ACTIVE,
        commissionRate: 15,
      },
    });
    vendor2Id = vendor2.id;

    const category = await prisma.category.create({
      data: {
        name: 'Checkout Test Category',
        slug: 'checkout-test-category',
      },
    });

    const product1 = await prisma.product.create({
      data: {
        vendorId: vendor1.id,
        categoryId: category.id,
        name: 'Product A',
        slug: 'product-a-checkout',
        description: 'Product A for checkout test',
        price: 50.0,
        compareAtPrice: 70.0,
        stock: 100,
        status: ProductStatus.ACTIVE,
        sku: 'PROD-A-001',
        thumbnail: 'https://example.com/product-a.jpg',
        images: [{ url: 'https://example.com/product-a.jpg', isPrimary: true }],
      },
    });
    productId = product1.id;

    const variant1 = await prisma.productVariant.create({
      data: {
        productId: product1.id,
        name: 'Large Blue',
        sku: 'PROD-A-001-LB',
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
        name: 'Product B',
        slug: 'product-b-checkout',
        description: 'Product B for checkout test',
        price: 30.0,
        stock: 200,
        status: ProductStatus.ACTIVE,
        sku: 'PROD-B-001',
        thumbnail: 'https://example.com/product-b.jpg',
      },
    });
    product2Id = product2.id;

    const address = await prisma.address.create({
      data: {
        userId: user.id,
        firstName: 'Test',
        lastName: 'Customer',
        addressLine1: '123 Test Street',
        city: 'Test City',
        state: 'TS',
        postalCode: '12345',
        country: 'USA',
        phone: '+1234567890',
        isDefault: true,
      },
    });
    addressId = address.id;

    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'checkout-test@example.com',
        password: 'Password123!',
      });

    authToken = loginResponse.body.accessToken;
  }

  async function cleanupTestData() {
    await prisma.orderStatusHistory.deleteMany({});
    await prisma.orderItem.deleteMany({});
    await prisma.order.deleteMany({});
    await prisma.checkoutSession.deleteMany({});
    await prisma.cartItem.deleteMany({});
    await prisma.cart.deleteMany({});
    await prisma.address.deleteMany({});
    await prisma.productVariant.deleteMany({});
    await prisma.product.deleteMany({});
    await prisma.category.deleteMany({});
    await prisma.vendor.deleteMany({});
    await prisma.userProfile.deleteMany({});
    await prisma.user.deleteMany({
      where: {
        email: {
          contains: 'checkout',
        },
      },
    });
  }

  describe('Checkout Flow', () => {
    beforeAll(async () => {
      await prisma.cartItem.create({
        data: {
          userId,
          productId,
          variantId: null,
          quantity: 2,
          price: 50.0,
        },
      });

      await prisma.cartItem.create({
        data: {
          userId,
          productId: product2Id,
          variantId: null,
          quantity: 3,
          price: 30.0,
        },
      });
    });

    describe('POST /api/v1/checkout/initiate', () => {
      it('should initiate checkout session successfully', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/v1/checkout/initiate')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            shippingAddressId: addressId,
            billingAddressId: addressId,
          })
          .expect(201);

        expect(response.body).toHaveProperty('sessionId');
        expect(response.body).toHaveProperty('clientSecret');
        expect(response.body).toHaveProperty('total');
        expect(response.body).toHaveProperty('subtotal');
        expect(response.body).toHaveProperty('shippingCost');
        expect(response.body).toHaveProperty('taxAmount');
        expect(response.body.subtotal).toBe(190.0);
      });

      it('should fail with invalid shipping address', async () => {
        await request(app.getHttpServer())
          .post('/api/v1/checkout/initiate')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            shippingAddressId: 'invalid-address-id',
          })
          .expect(404);
      });

      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .post('/api/v1/checkout/initiate')
          .send({
            shippingAddressId: addressId,
          })
          .expect(401);
      });
    });

    describe('GET /api/v1/checkout/session/:sessionId', () => {
      let sessionId: string;

      beforeAll(async () => {
        const response = await request(app.getHttpServer())
          .post('/api/v1/checkout/initiate')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            shippingAddressId: addressId,
          });

        sessionId = response.body.sessionId;
      });

      it('should retrieve checkout session', async () => {
        const response = await request(app.getHttpServer())
          .get(`/api/v1/checkout/session/${sessionId}`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('sessionId', sessionId);
        expect(response.body).toHaveProperty('subtotal');
        expect(response.body).toHaveProperty('total');
      });

      it('should fail with invalid session ID', async () => {
        await request(app.getHttpServer())
          .get('/api/v1/checkout/session/invalid-session-id')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(404);
      });
    });

    describe('POST /api/v1/checkout/session/:sessionId/apply-coupon', () => {
      let sessionId: string;

      beforeAll(async () => {
        await prisma.coupon.create({
          data: {
            code: 'TEST10',
            type: 'PERCENTAGE',
            discountValue: 10,
            isActive: true,
            usageLimit: 100,
            usageCount: 0,
            validFrom: new Date(),
            validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          },
        });

        const response = await request(app.getHttpServer())
          .post('/api/v1/checkout/initiate')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            shippingAddressId: addressId,
          });

        sessionId = response.body.sessionId;
      });

      it('should apply valid coupon code', async () => {
        const response = await request(app.getHttpServer())
          .post(`/api/v1/checkout/session/${sessionId}/apply-coupon`)
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            couponCode: 'TEST10',
          })
          .expect(200);

        expect(response.body).toHaveProperty('discountAmount');
        expect(response.body.discountAmount).toBeGreaterThan(0);
      });

      it('should fail with invalid coupon code', async () => {
        await request(app.getHttpServer())
          .post(`/api/v1/checkout/session/${sessionId}/apply-coupon`)
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            couponCode: 'INVALID',
          })
          .expect(400);
      });
    });

    describe('POST /api/v1/checkout/session/:sessionId/create-order', () => {
      let sessionId: string;

      beforeEach(async () => {
        await prisma.cartItem.deleteMany({ where: { userId } });
        
        await prisma.cartItem.create({
          data: {
            userId,
            productId,
            quantity: 1,
            price: 50.0,
          },
        });

        const response = await request(app.getHttpServer())
          .post('/api/v1/checkout/initiate')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            shippingAddressId: addressId,
          });

        sessionId = response.body.sessionId;
      });

      it('should create order from checkout session', async () => {
        const response = await request(app.getHttpServer())
          .post(`/api/v1/checkout/session/${sessionId}/create-order`)
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            paymentMethod: PaymentMethod.STRIPE,
          })
          .expect(201);

        expect(response.body).toHaveProperty('orderId');
        expect(response.body).toHaveProperty('orderNumber');
        expect(response.body).toHaveProperty('paymentIntentId');
        expect(response.body).toHaveProperty('clientSecret');
        expect(response.body).toHaveProperty('amount');
      });

      it('should clear cart after order creation', async () => {
        await request(app.getHttpServer())
          .post(`/api/v1/checkout/session/${sessionId}/create-order`)
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            paymentMethod: PaymentMethod.STRIPE,
          })
          .expect(201);

        const cartItems = await prisma.cartItem.findMany({
          where: { userId },
        });

        expect(cartItems).toHaveLength(0);
      });
    });
  });

  describe('Orders Management', () => {
    let orderId: string;
    let orderNumber: string;

    beforeAll(async () => {
      await prisma.cartItem.deleteMany({ where: { userId } });
      
      await prisma.cartItem.create({
        data: {
          userId,
          productId,
          quantity: 2,
          price: 50.0,
        },
      });

      const checkoutResponse = await request(app.getHttpServer())
        .post('/api/v1/checkout/initiate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          shippingAddressId: addressId,
        });

      const orderResponse = await request(app.getHttpServer())
        .post(`/api/v1/checkout/session/${checkoutResponse.body.sessionId}/create-order`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          paymentMethod: PaymentMethod.STRIPE,
        });

      orderId = orderResponse.body.orderId;
      orderNumber = orderResponse.body.orderNumber;
    });

    describe('GET /api/v1/orders', () => {
      it('should retrieve user orders', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/orders')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('orders');
        expect(response.body).toHaveProperty('total');
        expect(Array.isArray(response.body.orders)).toBe(true);
        expect(response.body.orders.length).toBeGreaterThan(0);
      });

      it('should support pagination', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/orders')
          .query({ page: 1, limit: 10 })
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('page', 1);
        expect(response.body).toHaveProperty('limit', 10);
        expect(response.body).toHaveProperty('totalPages');
      });

      it('should filter by order status', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/v1/orders')
          .query({ status: OrderStatus.PENDING })
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(Array.isArray(response.body.orders)).toBe(true);
      });
    });

    describe('GET /api/v1/orders/:id', () => {
      it('should retrieve specific order', async () => {
        const response = await request(app.getHttpServer())
          .get(`/api/v1/orders/${orderId}`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('id', orderId);
        expect(response.body).toHaveProperty('orderNumber', orderNumber);
        expect(response.body).toHaveProperty('items');
        expect(response.body).toHaveProperty('status');
        expect(response.body).toHaveProperty('total');
        expect(Array.isArray(response.body.items)).toBe(true);
      });

      it('should fail with invalid order ID', async () => {
        await request(app.getHttpServer())
          .get('/api/v1/orders/invalid-order-id')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(404);
      });

      it('should prevent access to other user orders', async () => {
        const otherUser = await prisma.user.create({
          data: {
            email: 'other-checkout@example.com',
            password: await bcrypt.hash('Password123!', 10),
            firstName: 'Other',
            lastName: 'User',
            role: UserRole.CUSTOMER,
            status: UserStatus.ACTIVE,
            emailVerified: true,
          },
        });

        const loginResponse = await request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({
            email: 'other-checkout@example.com',
            password: 'Password123!',
          });

        await request(app.getHttpServer())
          .get(`/api/v1/orders/${orderId}`)
          .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
          .expect(403);

        await prisma.user.delete({ where: { id: otherUser.id } });
      });
    });

    describe('POST /api/v1/orders/:id/cancel', () => {
      it('should cancel pending order', async () => {
        await prisma.cartItem.create({
          data: {
            userId,
            productId,
            quantity: 1,
            price: 50.0,
          },
        });

        const checkoutResponse = await request(app.getHttpServer())
          .post('/api/v1/checkout/initiate')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            shippingAddressId: addressId,
          });

        const orderResponse = await request(app.getHttpServer())
          .post(`/api/v1/checkout/session/${checkoutResponse.body.sessionId}/create-order`)
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            paymentMethod: PaymentMethod.STRIPE,
          });

        const cancelResponse = await request(app.getHttpServer())
          .post(`/api/v1/orders/${orderResponse.body.orderId}/cancel`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(cancelResponse.body).toHaveProperty('status', OrderStatus.CANCELLED);
      });

      it('should restore stock when order is cancelled', async () => {
        const productBefore = await prisma.product.findUnique({
          where: { id: productId },
          select: { stock: true },
        });

        await prisma.cartItem.create({
          data: {
            userId,
            productId,
            quantity: 5,
            price: 50.0,
          },
        });

        const checkoutResponse = await request(app.getHttpServer())
          .post('/api/v1/checkout/initiate')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            shippingAddressId: addressId,
          });

        const orderResponse = await request(app.getHttpServer())
          .post(`/api/v1/checkout/session/${checkoutResponse.body.sessionId}/create-order`)
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            paymentMethod: PaymentMethod.STRIPE,
          });

        await request(app.getHttpServer())
          .post(`/api/v1/orders/${orderResponse.body.orderId}/cancel`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        const productAfter = await prisma.product.findUnique({
          where: { id: productId },
          select: { stock: true },
        });

        expect(productAfter.stock).toBe(productBefore.stock);
      });
    });
  });

  describe('Multi-Vendor Order Flow', () => {
    beforeEach(async () => {
      await prisma.cartItem.deleteMany({ where: { userId } });
    });

    it('should create separate order items for different vendors', async () => {
      await prisma.cartItem.create({
        data: {
          userId,
          productId,
          quantity: 2,
          price: 50.0,
        },
      });

      await prisma.cartItem.create({
        data: {
          userId,
          productId: product2Id,
          quantity: 3,
          price: 30.0,
        },
      });

      const checkoutResponse = await request(app.getHttpServer())
        .post('/api/v1/checkout/initiate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          shippingAddressId: addressId,
        });

      const orderResponse = await request(app.getHttpServer())
        .post(`/api/v1/checkout/session/${checkoutResponse.body.sessionId}/create-order`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          paymentMethod: PaymentMethod.STRIPE,
        })
        .expect(201);

      const order = await prisma.order.findUnique({
        where: { id: orderResponse.body.orderId },
        include: {
          items: {
            include: {
              vendor: true,
            },
          },
        },
      });

      const vendorIds = new Set(order.items.map((item) => item.vendorId));
      expect(vendorIds.size).toBe(2);
      expect(order.items).toHaveLength(2);
    });

    it('should calculate correct commission for each vendor', async () => {
      await prisma.cartItem.create({
        data: {
          userId,
          productId,
          quantity: 1,
          price: 50.0,
        },
      });

      const checkoutResponse = await request(app.getHttpServer())
        .post('/api/v1/checkout/initiate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          shippingAddressId: addressId,
        });

      const orderResponse = await request(app.getHttpServer())
        .post(`/api/v1/checkout/session/${checkoutResponse.body.sessionId}/create-order`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          paymentMethod: PaymentMethod.STRIPE,
        });

      const order = await prisma.order.findUnique({
        where: { id: orderResponse.body.orderId },
        include: {
          items: true,
        },
      });

      const orderItem = order.items[0];
      expect(orderItem).toHaveProperty('commissionRate');
      expect(orderItem).toHaveProperty('commissionAmount');
      expect(orderItem).toHaveProperty('vendorPayout');
      expect(orderItem.commissionRate).toBe(10);
      expect(orderItem.commissionAmount).toBe(5);
      expect(orderItem.vendorPayout).toBe(45);
    });
  });

  describe('Order Stock Management', () => {
    it('should reduce product stock when order is created', async () => {
      const productBefore = await prisma.product.findUnique({
        where: { id: productId },
        select: { stock: true },
      });

      await prisma.cartItem.deleteMany({ where: { userId } });
      await prisma.cartItem.create({
        data: {
          userId,
          productId,
          quantity: 10,
          price: 50.0,
        },
      });

      const checkoutResponse = await request(app.getHttpServer())
        .post('/api/v1/checkout/initiate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          shippingAddressId: addressId,
        });

      await request(app.getHttpServer())
        .post(`/api/v1/checkout/session/${checkoutResponse.body.sessionId}/create-order`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          paymentMethod: PaymentMethod.STRIPE,
        })
        .expect(201);

      const productAfter = await prisma.product.findUnique({
        where: { id: productId },
        select: { stock: true },
      });

      expect(productAfter.stock).toBe(productBefore.stock - 10);
    });

    it('should fail checkout when product is out of stock', async () => {
      await prisma.product.update({
        where: { id: productId },
        data: { stock: 0 },
      });

      await prisma.cartItem.deleteMany({ where: { userId } });
      await prisma.cartItem.create({
        data: {
          userId,
          productId,
          quantity: 1,
          price: 50.0,
        },
      });

      const checkoutResponse = await request(app.getHttpServer())
        .post('/api/v1/checkout/initiate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          shippingAddressId: addressId,
        });

      await request(app.getHttpServer())
        .post(`/api/v1/checkout/session/${checkoutResponse.body.sessionId}/create-order`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          paymentMethod: PaymentMethod.STRIPE,
        })
        .expect(400);

      await prisma.product.update({
        where: { id: productId },
        data: { stock: 100 },
      });
    });

    it('should handle variant stock correctly', async () => {
      const variantBefore = await prisma.productVariant.findUnique({
        where: { id: variantId },
        select: { stock: true },
      });

      await prisma.cartItem.deleteMany({ where: { userId } });
      await prisma.cartItem.create({
        data: {
          userId,
          productId,
          variantId,
          quantity: 5,
          price: 55.0,
        },
      });

      const checkoutResponse = await request(app.getHttpServer())
        .post('/api/v1/checkout/initiate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          shippingAddressId: addressId,
        });

      await request(app.getHttpServer())
        .post(`/api/v1/checkout/session/${checkoutResponse.body.sessionId}/create-order`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          paymentMethod: PaymentMethod.STRIPE,
        })
        .expect(201);

      const variantAfter = await prisma.productVariant.findUnique({
        where: { id: variantId },
        select: { stock: true },
      });

      expect(variantAfter.stock).toBe(variantBefore.stock - 5);
    });
  });

  describe('Order Status Tracking', () => {
    it('should create status history when order is created', async () => {
      await prisma.cartItem.deleteMany({ where: { userId } });
      await prisma.cartItem.create({
        data: {
          userId,
          productId,
          quantity: 1,
          price: 50.0,
        },
      });

      const checkoutResponse = await request(app.getHttpServer())
        .post('/api/v1/checkout/initiate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          shippingAddressId: addressId,
        });

      const orderResponse = await request(app.getHttpServer())
        .post(`/api/v1/checkout/session/${checkoutResponse.body.sessionId}/create-order`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          paymentMethod: PaymentMethod.STRIPE,
        });

      const statusHistory = await prisma.orderStatusHistory.findMany({
        where: { orderId: orderResponse.body.orderId },
      });

      expect(statusHistory).toHaveLength(1);
      expect(statusHistory[0].status).toBe(OrderStatus.PENDING);
    });
  });

  describe('Empty Cart Validation', () => {
    it('should fail checkout with empty cart', async () => {
      await prisma.cartItem.deleteMany({ where: { userId } });

      await request(app.getHttpServer())
        .post('/api/v1/checkout/initiate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          shippingAddressId: addressId,
        })
        .expect(400);
    });
  });

  describe('Address Validation', () => {
    it('should require shipping address for checkout', async () => {
      await prisma.cartItem.deleteMany({ where: { userId } });
      await prisma.cartItem.create({
        data: {
          userId,
          productId,
          quantity: 1,
          price: 50.0,
        },
      });

      await request(app.getHttpServer())
        .post('/api/v1/checkout/initiate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({})
        .expect(400);
    });
  });
});
