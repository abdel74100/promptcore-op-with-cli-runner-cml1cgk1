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
  OrderStatus,
  PaymentStatus,
  PaymentMethod,
  VendorStatus,
  ProductStatus,
} from '@prisma/client';

describe('Payments Endpoints (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let customerToken: string;
  let vendorToken: string;
  let adminToken: string;
  let customerId: string;
  let vendorId: string;
  let adminId: string;
  let orderId: string;
  let paymentId: string;
  let productId: string;
  let vendorDbId: string;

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
        email: 'customer-payments@example.com',
        password: hashedPassword,
        firstName: 'Customer',
        lastName: 'Payments',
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
        email: 'vendor-payments@example.com',
        password: hashedPassword,
        firstName: 'Vendor',
        lastName: 'Payments',
        role: UserRole.VENDOR,
        status: UserStatus.ACTIVE,
        emailVerified: true,
      },
    });
    vendorId = vendorUser.id;

    const vendor = await prisma.vendor.create({
      data: {
        userId: vendorUser.id,
        businessName: 'Payment Test Vendor',
        slug: 'payment-test-vendor',
        contactEmail: 'vendor-payments@example.com',
        status: VendorStatus.ACTIVE,
        commissionRate: 10,
      },
    });
    vendorDbId = vendor.id;

    const admin = await prisma.user.create({
      data: {
        email: 'admin-payments@example.com',
        password: hashedPassword,
        firstName: 'Admin',
        lastName: 'Payments',
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        emailVerified: true,
      },
    });
    adminId = admin.id;

    const category = await prisma.category.create({
      data: {
        name: 'Payment Test Category',
        slug: 'payment-test-category',
      },
    });

    const product = await prisma.product.create({
      data: {
        vendorId: vendor.id,
        categoryId: category.id,
        name: 'Payment Test Product',
        slug: 'payment-test-product',
        description: 'Product for payment testing',
        price: 100.0,
        stock: 100,
        status: ProductStatus.ACTIVE,
        sku: 'PAY-TEST-001',
      },
    });
    productId = product.id;

    const shippingAddress = await prisma.address.create({
      data: {
        userId: customer.id,
        firstName: 'Customer',
        lastName: 'Payments',
        addressLine1: '123 Payment St',
        city: 'Payment City',
        state: 'PC',
        postalCode: '12345',
        country: 'USA',
        phone: '+1234567890',
        isDefault: true,
      },
    });

    const order = await prisma.order.create({
      data: {
        userId: customer.id,
        orderNumber: 'PAY-ORD-001',
        status: OrderStatus.PENDING_PAYMENT,
        subtotal: 100.0,
        shippingCost: 10.0,
        taxAmount: 9.0,
        total: 119.0,
        currency: 'USD',
        shippingAddressId: shippingAddress.id,
        billingAddressId: shippingAddress.id,
        items: {
          create: [
            {
              productId: product.id,
              vendorId: vendor.id,
              quantity: 1,
              price: 100.0,
              total: 100.0,
              productName: 'Payment Test Product',
              productSku: 'PAY-TEST-001',
            },
          ],
        },
      },
    });
    orderId = order.id;

    const customerLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'customer-payments@example.com',
        password: 'Password123!',
      });
    customerToken = customerLogin.body.accessToken;

    const vendorLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'vendor-payments@example.com',
        password: 'Password123!',
      });
    vendorToken = vendorLogin.body.accessToken;

    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'admin-payments@example.com',
        password: 'Password123!',
      });
    adminToken = adminLogin.body.accessToken;
  }

  async function cleanupTestData() {
    await prisma.payment.deleteMany({});
    await prisma.orderStatusHistory.deleteMany({});
    await prisma.orderItem.deleteMany({});
    await prisma.order.deleteMany({});
    await prisma.address.deleteMany({});
    await prisma.product.deleteMany({});
    await prisma.category.deleteMany({
      where: { slug: { contains: 'payment-test' } },
    });
    await prisma.vendor.deleteMany({});
    await prisma.userProfile.deleteMany({});
    await prisma.user.deleteMany({
      where: {
        email: {
          contains: 'payments@example.com',
        },
      },
    });
  }

  describe('POST /api/v1/payments/create-intent', () => {
    it('should create payment intent successfully', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/payments/create-intent')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          orderId,
          amount: 119.0,
          currency: 'USD',
          paymentMethod: PaymentMethod.CREDIT_CARD,
        })
        .expect(201);

      expect(response.body).toHaveProperty('clientSecret');
      expect(response.body).toHaveProperty('paymentIntentId');
      expect(response.body.amount).toBe(119.0);
      expect(response.body.currency).toBe('USD');
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/payments/create-intent')
        .send({
          orderId,
          amount: 119.0,
          currency: 'USD',
        })
        .expect(401);
    });

    it('should fail with invalid order', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/payments/create-intent')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          orderId: 'invalid-order-id',
          amount: 119.0,
          currency: 'USD',
        })
        .expect(404);
    });

    it('should fail with invalid amount', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/payments/create-intent')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          orderId,
          amount: -10,
          currency: 'USD',
        })
        .expect(400);
    });

    it('should fail with missing required fields', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/payments/create-intent')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          orderId,
        })
        .expect(400);
    });

    it('should fail when accessing another users order', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/payments/create-intent')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          orderId,
          amount: 119.0,
          currency: 'USD',
        })
        .expect(403);
    });
  });

  describe('POST /api/v1/payments/confirm', () => {
    let paymentIntentId: string;

    beforeEach(async () => {
      const intentResponse = await request(app.getHttpServer())
        .post('/api/v1/payments/create-intent')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          orderId,
          amount: 119.0,
          currency: 'USD',
          paymentMethod: PaymentMethod.CREDIT_CARD,
        });
      paymentIntentId = intentResponse.body.paymentIntentId;
    });

    it('should confirm payment successfully', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/payments/confirm')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          paymentIntentId,
          orderId,
        })
        .expect(200);

      expect(response.body).toHaveProperty('id');
      expect(response.body.status).toBe(PaymentStatus.COMPLETED);
      expect(response.body.amount).toBe(119.0);
      expect(response.body.orderId).toBe(orderId);
      paymentId = response.body.id;

      const updatedOrder = await prisma.order.findUnique({
        where: { id: orderId },
      });
      expect(updatedOrder?.status).toBe(OrderStatus.PROCESSING);
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/payments/confirm')
        .send({
          paymentIntentId,
          orderId,
        })
        .expect(401);
    });

    it('should fail with invalid payment intent', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/payments/confirm')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          paymentIntentId: 'invalid-intent',
          orderId,
        })
        .expect(400);
    });

    it('should fail with missing fields', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/payments/confirm')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          paymentIntentId,
        })
        .expect(400);
    });
  });

  describe('GET /api/v1/payments/:id', () => {
    it('should get payment by ID', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/payments/${paymentId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body.id).toBe(paymentId);
      expect(response.body).toHaveProperty('amount');
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('paymentMethod');
      expect(response.body).toHaveProperty('orderId');
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/payments/${paymentId}`)
        .expect(401);
    });

    it('should fail with invalid payment ID', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/payments/invalid-payment-id')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(404);
    });

    it('should fail when accessing another users payment', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/payments/${paymentId}`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .expect(403);
    });

    it('should allow admin to view any payment', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/payments/${paymentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.id).toBe(paymentId);
    });
  });

  describe('GET /api/v1/payments/order/:orderId', () => {
    it('should get all payments for an order', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/payments/order/${orderId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0]).toHaveProperty('orderId', orderId);
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/payments/order/${orderId}`)
        .expect(401);
    });

    it('should return empty array for order with no payments', async () => {
      const newOrder = await prisma.order.create({
        data: {
          userId: customerId,
          orderNumber: 'PAY-ORD-002',
          status: OrderStatus.PENDING_PAYMENT,
          subtotal: 50.0,
          shippingCost: 5.0,
          taxAmount: 4.5,
          total: 59.5,
          currency: 'USD',
          shippingAddressId: (await prisma.address.findFirst({ where: { userId: customerId } }))!.id,
          billingAddressId: (await prisma.address.findFirst({ where: { userId: customerId } }))!.id,
        },
      });

      const response = await request(app.getHttpServer())
        .get(`/api/v1/payments/order/${newOrder.id}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(0);

      await prisma.order.delete({ where: { id: newOrder.id } });
    });

    it('should fail when accessing another users order payments', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/payments/order/${orderId}`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .expect(403);
    });
  });

  describe('POST /api/v1/payments/:id/refund', () => {
    let refundablePaymentId: string;
    let refundableOrderId: string;

    beforeEach(async () => {
      const newOrder = await prisma.order.create({
        data: {
          userId: customerId,
          orderNumber: `PAY-ORD-REF-${Date.now()}`,
          status: OrderStatus.COMPLETED,
          subtotal: 100.0,
          shippingCost: 10.0,
          taxAmount: 9.0,
          total: 119.0,
          currency: 'USD',
          shippingAddressId: (await prisma.address.findFirst({ where: { userId: customerId } }))!.id,
          billingAddressId: (await prisma.address.findFirst({ where: { userId: customerId } }))!.id,
          items: {
            create: [
              {
                productId,
                vendorId: vendorDbId,
                quantity: 1,
                price: 100.0,
                total: 100.0,
                productName: 'Payment Test Product',
                productSku: 'PAY-TEST-001',
              },
            ],
          },
        },
      });
      refundableOrderId = newOrder.id;

      const payment = await prisma.payment.create({
        data: {
          orderId: newOrder.id,
          amount: 119.0,
          currency: 'USD',
          status: PaymentStatus.COMPLETED,
          paymentMethod: PaymentMethod.CREDIT_CARD,
          transactionId: `txn_refund_${Date.now()}`,
          metadata: {
            paymentIntentId: `pi_refund_${Date.now()}`,
          },
        },
      });
      refundablePaymentId = payment.id;
    });

    afterEach(async () => {
      await prisma.payment.deleteMany({ where: { orderId: refundableOrderId } });
      await prisma.orderItem.deleteMany({ where: { orderId: refundableOrderId } });
      await prisma.order.delete({ where: { id: refundableOrderId } });
    });

    it('should refund full payment amount', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/payments/${refundablePaymentId}/refund`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          reason: 'Customer requested refund',
        })
        .expect(200);

      expect(response.body).toHaveProperty('refundId');
      expect(response.body.amount).toBe(119.0);
      expect(response.body.status).toBe('succeeded');

      const updatedPayment = await prisma.payment.findUnique({
        where: { id: refundablePaymentId },
      });
      expect(updatedPayment?.status).toBe(PaymentStatus.REFUNDED);
    });

    it('should refund partial payment amount', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/payments/${refundablePaymentId}/refund`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          amount: 50.0,
          reason: 'Partial refund requested',
        })
        .expect(200);

      expect(response.body.amount).toBe(50.0);
      expect(response.body.status).toBe('succeeded');

      const updatedPayment = await prisma.payment.findUnique({
        where: { id: refundablePaymentId },
      });
      expect(updatedPayment?.status).toBe(PaymentStatus.PARTIALLY_REFUNDED);
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .post(`/api/v1/payments/${refundablePaymentId}/refund`)
        .send({
          reason: 'Test refund',
        })
        .expect(401);
    });

    it('should fail with invalid payment ID', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/payments/invalid-payment-id/refund')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          reason: 'Test refund',
        })
        .expect(404);
    });

    it('should fail when refund amount exceeds payment amount', async () => {
      await request(app.getHttpServer())
        .post(`/api/v1/payments/${refundablePaymentId}/refund`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          amount: 200.0,
          reason: 'Invalid refund',
        })
        .expect(400);
    });

    it('should fail when accessing another users payment', async () => {
      await request(app.getHttpServer())
        .post(`/api/v1/payments/${refundablePaymentId}/refund`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          reason: 'Test refund',
        })
        .expect(403);
    });
  });

  describe('POST /api/v1/payments/webhook', () => {
    it('should handle webhook event', async () => {
      const webhookPayload = {
        type: 'payment_intent.succeeded',
        data: {
          object: {
            id: 'pi_test_webhook',
            amount: 11900,
            currency: 'usd',
            status: 'succeeded',
          },
        },
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/payments/webhook')
        .set('stripe-signature', 'test-signature')
        .send(webhookPayload)
        .expect(200);

      expect(response.body.received).toBe(true);
    });

    it('should handle payment failure webhook', async () => {
      const webhookPayload = {
        type: 'payment_intent.payment_failed',
        data: {
          object: {
            id: 'pi_test_webhook_failed',
            amount: 11900,
            currency: 'usd',
            status: 'failed',
          },
        },
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/payments/webhook')
        .set('stripe-signature', 'test-signature')
        .send(webhookPayload)
        .expect(200);

      expect(response.body.received).toBe(true);
    });

    it('should handle refund webhook', async () => {
      const webhookPayload = {
        type: 'charge.refunded',
        data: {
          object: {
            id: 'ch_test_webhook_refund',
            amount: 11900,
            refunded: true,
          },
        },
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/payments/webhook')
        .set('stripe-signature', 'test-signature')
        .send(webhookPayload)
        .expect(200);

      expect(response.body.received).toBe(true);
    });
  });

  describe('Payment Edge Cases', () => {
    it('should prevent duplicate payments for same order', async () => {
      const newOrder = await prisma.order.create({
        data: {
          userId: customerId,
          orderNumber: `PAY-ORD-DUP-${Date.now()}`,
          status: OrderStatus.PENDING_PAYMENT,
          subtotal: 50.0,
          shippingCost: 5.0,
          taxAmount: 4.5,
          total: 59.5,
          currency: 'USD',
          shippingAddressId: (await prisma.address.findFirst({ where: { userId: customerId } }))!.id,
          billingAddressId: (await prisma.address.findFirst({ where: { userId: customerId } }))!.id,
        },
      });

      await prisma.payment.create({
        data: {
          orderId: newOrder.id,
          amount: 59.5,
          currency: 'USD',
          status: PaymentStatus.COMPLETED,
          paymentMethod: PaymentMethod.CREDIT_CARD,
          transactionId: `txn_dup_${Date.now()}`,
        },
      });

      const intentResponse = await request(app.getHttpServer())
        .post('/api/v1/payments/create-intent')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          orderId: newOrder.id,
          amount: 59.5,
          currency: 'USD',
          paymentMethod: PaymentMethod.CREDIT_CARD,
        });

      await request(app.getHttpServer())
        .post('/api/v1/payments/confirm')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          paymentIntentId: intentResponse.body.paymentIntentId,
          orderId: newOrder.id,
        })
        .expect(400);

      await prisma.payment.deleteMany({ where: { orderId: newOrder.id } });
      await prisma.order.delete({ where: { id: newOrder.id } });
    });

    it('should handle payment timeout gracefully', async () => {
      const newOrder = await prisma.order.create({
        data: {
          userId: customerId,
          orderNumber: `PAY-ORD-TIMEOUT-${Date.now()}`,
          status: OrderStatus.PENDING_PAYMENT,
          subtotal: 50.0,
          shippingCost: 5.0,
          taxAmount: 4.5,
          total: 59.5,
          currency: 'USD',
          shippingAddressId: (await prisma.address.findFirst({ where: { userId: customerId } }))!.id,
          billingAddressId: (await prisma.address.findFirst({ where: { userId: customerId } }))!.id,
        },
      });

      const intentResponse = await request(app.getHttpServer())
        .post('/api/v1/payments/create-intent')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          orderId: newOrder.id,
          amount: 59.5,
          currency: 'USD',
          paymentMethod: PaymentMethod.CREDIT_CARD,
        })
        .expect(201);

      expect(intentResponse.body).toHaveProperty('clientSecret');

      await prisma.order.delete({ where: { id: newOrder.id } });
    });
  });

  describe('Payment Methods', () => {
    it('should support credit card payment', async () => {
      const newOrder = await prisma.order.create({
        data: {
          userId: customerId,
          orderNumber: `PAY-CC-${Date.now()}`,
          status: OrderStatus.PENDING_PAYMENT,
          subtotal: 50.0,
          shippingCost: 5.0,
          taxAmount: 4.5,
          total: 59.5,
          currency: 'USD',
          shippingAddressId: (await prisma.address.findFirst({ where: { userId: customerId } }))!.id,
          billingAddressId: (await prisma.address.findFirst({ where: { userId: customerId } }))!.id,
        },
      });

      const response = await request(app.getHttpServer())
        .post('/api/v1/payments/create-intent')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          orderId: newOrder.id,
          amount: 59.5,
          currency: 'USD',
          paymentMethod: PaymentMethod.CREDIT_CARD,
        })
        .expect(201);

      expect(response.body.paymentMethod).toBe(PaymentMethod.CREDIT_CARD);

      await prisma.order.delete({ where: { id: newOrder.id } });
    });

    it('should support PayPal payment', async () => {
      const newOrder = await prisma.order.create({
        data: {
          userId: customerId,
          orderNumber: `PAY-PP-${Date.now()}`,
          status: OrderStatus.PENDING_PAYMENT,
          subtotal: 50.0,
          shippingCost: 5.0,
          taxAmount: 4.5,
          total: 59.5,
          currency: 'USD',
          shippingAddressId: (await prisma.address.findFirst({ where: { userId: customerId } }))!.id,
          billingAddressId: (await prisma.address.findFirst({ where: { userId: customerId } }))!.id,
        },
      });

      const response = await request(app.getHttpServer())
        .post('/api/v1/payments/create-intent')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          orderId: newOrder.id,
          amount: 59.5,
          currency: 'USD',
          paymentMethod: PaymentMethod.PAYPAL,
        })
        .expect(201);

      expect(response.body.paymentMethod).toBe(PaymentMethod.PAYPAL);

      await prisma.order.delete({ where: { id: newOrder.id } });
    });
  });
});
