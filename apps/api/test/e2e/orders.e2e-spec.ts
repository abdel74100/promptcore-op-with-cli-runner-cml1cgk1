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

describe('Orders Endpoints (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let customerToken: string;
  let vendorToken: string;
  let adminToken: string;
  let customerId: string;
  let vendorId: string;
  let vendor2Id: string;
  let productId: string;
  let product2Id: string;
  let addressId: string;
  let orderId: string;
  let order2Id: string;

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
        email: 'orders-customer@example.com',
        password: hashedPassword,
        firstName: 'Customer',
        lastName: 'Orders',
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
        email: 'orders-vendor@example.com',
        password: hashedPassword,
        firstName: 'Vendor',
        lastName: 'Orders',
        role: UserRole.VENDOR,
        status: UserStatus.ACTIVE,
        emailVerified: true,
      },
    });

    const vendor = await prisma.vendor.create({
      data: {
        userId: vendorUser.id,
        businessName: 'Orders Test Vendor 1',
        slug: 'orders-test-vendor-1',
        contactEmail: 'orders-vendor@example.com',
        status: VendorStatus.ACTIVE,
        commissionRate: 10,
      },
    });
    vendorId = vendor.id;

    const vendor2User = await prisma.user.create({
      data: {
        email: 'orders-vendor2@example.com',
        password: hashedPassword,
        firstName: 'Vendor2',
        lastName: 'Orders',
        role: UserRole.VENDOR,
        status: UserStatus.ACTIVE,
        emailVerified: true,
      },
    });

    const vendor2 = await prisma.vendor.create({
      data: {
        userId: vendor2User.id,
        businessName: 'Orders Test Vendor 2',
        slug: 'orders-test-vendor-2',
        contactEmail: 'orders-vendor2@example.com',
        status: VendorStatus.ACTIVE,
        commissionRate: 15,
      },
    });
    vendor2Id = vendor2.id;

    const adminUser = await prisma.user.create({
      data: {
        email: 'orders-admin@example.com',
        password: hashedPassword,
        firstName: 'Admin',
        lastName: 'Orders',
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        emailVerified: true,
      },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Orders Test Category',
        slug: 'orders-test-category',
      },
    });

    const product1 = await prisma.product.create({
      data: {
        vendorId,
        categoryId: category.id,
        name: 'Order Product 1',
        slug: 'order-product-1',
        description: 'Product 1 for orders',
        price: 100.0,
        stock: 100,
        status: ProductStatus.ACTIVE,
        sku: 'ORD-PROD-001',
      },
    });
    productId = product1.id;

    const product2 = await prisma.product.create({
      data: {
        vendorId: vendor2Id,
        categoryId: category.id,
        name: 'Order Product 2',
        slug: 'order-product-2',
        description: 'Product 2 for orders',
        price: 50.0,
        stock: 200,
        status: ProductStatus.ACTIVE,
        sku: 'ORD-PROD-002',
      },
    });
    product2Id = product2.id;

    const address = await prisma.address.create({
      data: {
        userId: customerId,
        firstName: 'Customer',
        lastName: 'Orders',
        addressLine1: '456 Order Street',
        city: 'Order City',
        state: 'OC',
        postalCode: '54321',
        country: 'USA',
        phone: '+9876543210',
        isDefault: true,
      },
    });
    addressId = address.id;

    const customerLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'orders-customer@example.com',
        password: 'Password123!',
      });
    customerToken = customerLogin.body.accessToken;

    const vendorLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'orders-vendor@example.com',
        password: 'Password123!',
      });
    vendorToken = vendorLogin.body.accessToken;

    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'orders-admin@example.com',
        password: 'Password123!',
      });
    adminToken = adminLogin.body.accessToken;

    const order1 = await prisma.order.create({
      data: {
        userId: customerId,
        orderNumber: 'ORD-TEST-001',
        status: OrderStatus.PENDING,
        subtotal: 200.0,
        shippingCost: 10.0,
        taxAmount: 20.0,
        total: 230.0,
        currency: 'USD',
        shippingAddress: {
          firstName: 'Customer',
          lastName: 'Orders',
          addressLine1: '456 Order Street',
          city: 'Order City',
          state: 'OC',
          postalCode: '54321',
          country: 'USA',
          phone: '+9876543210',
        },
        billingAddress: {
          firstName: 'Customer',
          lastName: 'Orders',
          addressLine1: '456 Order Street',
          city: 'Order City',
          state: 'OC',
          postalCode: '54321',
          country: 'USA',
          phone: '+9876543210',
        },
        items: {
          create: [
            {
              productId,
              vendorId,
              name: 'Order Product 1',
              sku: 'ORD-PROD-001',
              price: 100.0,
              quantity: 2,
              subtotal: 200.0,
            },
          ],
        },
        payment: {
          create: {
            amount: 230.0,
            currency: 'USD',
            method: PaymentMethod.CARD,
            status: PaymentStatus.PENDING,
          },
        },
        statusHistory: {
          create: {
            status: OrderStatus.PENDING,
            changedById: customerId,
            notes: 'Order created',
          },
        },
      },
    });
    orderId = order1.id;

    const order2 = await prisma.order.create({
      data: {
        userId: customerId,
        orderNumber: 'ORD-TEST-002',
        status: OrderStatus.PROCESSING,
        subtotal: 100.0,
        shippingCost: 10.0,
        taxAmount: 10.0,
        total: 120.0,
        currency: 'USD',
        shippingAddress: {
          firstName: 'Customer',
          lastName: 'Orders',
          addressLine1: '456 Order Street',
          city: 'Order City',
          state: 'OC',
          postalCode: '54321',
          country: 'USA',
          phone: '+9876543210',
        },
        billingAddress: {
          firstName: 'Customer',
          lastName: 'Orders',
          addressLine1: '456 Order Street',
          city: 'Order City',
          state: 'OC',
          postalCode: '54321',
          country: 'USA',
          phone: '+9876543210',
        },
        items: {
          create: [
            {
              productId: product2Id,
              vendorId: vendor2Id,
              name: 'Order Product 2',
              sku: 'ORD-PROD-002',
              price: 50.0,
              quantity: 2,
              subtotal: 100.0,
            },
          ],
        },
        payment: {
          create: {
            amount: 120.0,
            currency: 'USD',
            method: PaymentMethod.CARD,
            status: PaymentStatus.COMPLETED,
            transactionId: 'test_txn_002',
          },
        },
        statusHistory: {
          create: {
            status: OrderStatus.PROCESSING,
            changedById: customerId,
            notes: 'Order processing',
          },
        },
      },
    });
    order2Id = order2.id;
  }

  async function cleanupTestData() {
    await prisma.orderStatusHistory.deleteMany({});
    await prisma.payment.deleteMany({});
    await prisma.orderItem.deleteMany({});
    await prisma.order.deleteMany({});
    await prisma.address.deleteMany({});
    await prisma.product.deleteMany({});
    await prisma.category.deleteMany({
      where: { slug: { contains: 'orders-test' } },
    });
    await prisma.vendor.deleteMany({
      where: { slug: { contains: 'orders-test' } },
    });
    await prisma.userProfile.deleteMany({});
    await prisma.user.deleteMany({
      where: { email: { contains: 'orders-' } },
    });
  }

  describe('GET /api/v1/orders', () => {
    it('should get customer orders', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
      expect(response.body.data[0]).toHaveProperty('orderNumber');
      expect(response.body.data[0]).toHaveProperty('status');
    });

    it('should get vendor orders', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/orders')
        .set('Authorization', `Bearer ${vendorToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should get all orders as admin', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/orders')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThanOrEqual(2);
    });

    it('should filter orders by status', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/orders?status=PENDING')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body.data.every(order => order.status === OrderStatus.PENDING)).toBe(true);
    });

    it('should paginate results', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/orders?page=1&limit=1')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('meta');
      expect(response.body.meta).toHaveProperty('page', 1);
      expect(response.body.meta).toHaveProperty('limit', 1);
      expect(response.body.data.length).toBeLessThanOrEqual(1);
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/orders')
        .expect(401);
    });
  });

  describe('GET /api/v1/orders/:id', () => {
    it('should get order by ID as customer', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/orders/${orderId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id', orderId);
      expect(response.body).toHaveProperty('orderNumber');
      expect(response.body).toHaveProperty('items');
      expect(response.body).toHaveProperty('payment');
      expect(Array.isArray(response.body.items)).toBe(true);
    });

    it('should get order by ID as admin', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/orders/${orderId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id', orderId);
    });

    it('should fail to get another customer order', async () => {
      const otherCustomer = await prisma.user.create({
        data: {
          email: 'other-customer-orders@example.com',
          password: await bcrypt.hash('Password123!', 10),
          firstName: 'Other',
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

      const otherLogin = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          email: 'other-customer-orders@example.com',
          password: 'Password123!',
        });

      await request(app.getHttpServer())
        .get(`/api/v1/orders/${orderId}`)
        .set('Authorization', `Bearer ${otherLogin.body.accessToken}`)
        .expect(403);

      await prisma.userProfile.delete({ where: { userId: otherCustomer.id } });
      await prisma.user.delete({ where: { id: otherCustomer.id } });
    });

    it('should return 404 for non-existent order', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/orders/non-existent-id')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(404);
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/orders/${orderId}`)
        .expect(401);
    });
  });

  describe('POST /api/v1/orders', () => {
    it('should create a new order', async () => {
      await prisma.cartItem.create({
        data: {
          userId: customerId,
          productId,
          quantity: 1,
          price: 100.0,
        },
      });

      const response = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          shippingAddressId: addressId,
          billingAddressId: addressId,
          paymentMethod: PaymentMethod.CARD,
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('orderNumber');
      expect(response.body.status).toBe(OrderStatus.PENDING);
      expect(response.body.items.length).toBeGreaterThan(0);
    });

    it('should fail with empty cart', async () => {
      await prisma.cartItem.deleteMany({
        where: { userId: customerId },
      });

      await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          shippingAddressId: addressId,
          billingAddressId: addressId,
          paymentMethod: PaymentMethod.CARD,
        })
        .expect(400);
    });

    it('should fail with invalid address', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          shippingAddressId: 'invalid-address-id',
          billingAddressId: addressId,
          paymentMethod: PaymentMethod.CARD,
        })
        .expect(404);
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/orders')
        .send({
          shippingAddressId: addressId,
          billingAddressId: addressId,
          paymentMethod: PaymentMethod.CARD,
        })
        .expect(401);
    });
  });

  describe('PATCH /api/v1/orders/:id/status', () => {
    it('should update order status as admin', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: OrderStatus.PROCESSING,
          notes: 'Order is being processed',
        })
        .expect(200);

      expect(response.body.status).toBe(OrderStatus.PROCESSING);
    });

    it('should update order status as vendor', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          status: OrderStatus.SHIPPED,
          trackingNumber: 'TRACK123456',
        })
        .expect(200);

      expect(response.body.status).toBe(OrderStatus.SHIPPED);
    });

    it('should fail as customer', async () => {
      await request(app.getHttpServer())
        .patch(`/api/v1/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          status: OrderStatus.DELIVERED,
        })
        .expect(403);
    });

    it('should validate status transition', async () => {
      await request(app.getHttpServer())
        .patch(`/api/v1/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'INVALID_STATUS',
        })
        .expect(400);
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .patch(`/api/v1/orders/${orderId}/status`)
        .send({
          status: OrderStatus.DELIVERED,
        })
        .expect(401);
    });
  });

  describe('POST /api/v1/orders/:id/cancel', () => {
    it('should cancel order as customer', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/orders/${orderId}/cancel`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body.status).toBe(OrderStatus.CANCELLED);
    });

    it('should cancel order as admin', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/orders/${order2Id}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.status).toBe(OrderStatus.CANCELLED);
    });

    it('should fail to cancel already delivered order', async () => {
      const deliveredOrder = await prisma.order.create({
        data: {
          userId: customerId,
          orderNumber: 'ORD-TEST-DELIVERED',
          status: OrderStatus.DELIVERED,
          subtotal: 50.0,
          shippingCost: 5.0,
          taxAmount: 5.0,
          total: 60.0,
          currency: 'USD',
          shippingAddress: {
            firstName: 'Customer',
            lastName: 'Orders',
            addressLine1: '456 Order Street',
            city: 'Order City',
            state: 'OC',
            postalCode: '54321',
            country: 'USA',
            phone: '+9876543210',
          },
          billingAddress: {
            firstName: 'Customer',
            lastName: 'Orders',
            addressLine1: '456 Order Street',
            city: 'Order City',
            state: 'OC',
            postalCode: '54321',
            country: 'USA',
            phone: '+9876543210',
          },
        },
      });

      await request(app.getHttpServer())
        .post(`/api/v1/orders/${deliveredOrder.id}/cancel`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(400);

      await prisma.order.delete({ where: { id: deliveredOrder.id } });
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .post(`/api/v1/orders/${orderId}/cancel`)
        .expect(401);
    });
  });
});
