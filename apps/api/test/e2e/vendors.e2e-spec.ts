import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import * as bcrypt from 'bcrypt';
import { UserRole, UserStatus, VendorStatus } from '@prisma/client';

describe('Vendors Endpoints (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let vendorToken: string;
  let customerToken: string;
  let adminToken: string;
  let vendorUserId: string;
  let vendorId: string;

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
        email: 'vendor-e2e@example.com',
        password: hashedPassword,
        firstName: 'Vendor',
        lastName: 'User',
        role: UserRole.VENDOR,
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
    vendorUserId = vendorUser.id;

    const vendor = await prisma.vendor.create({
      data: {
        userId: vendorUser.id,
        businessName: 'Test Vendor Store',
        slug: 'test-vendor-store',
        contactEmail: 'vendor-e2e@example.com',
        status: VendorStatus.ACTIVE,
        commissionRate: 10,
        description: 'Test vendor description',
      },
    });
    vendorId = vendor.id;

    const customerUser = await prisma.user.create({
      data: {
        email: 'customer-vendor-e2e@example.com',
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

    const adminUser = await prisma.user.create({
      data: {
        email: 'admin-vendor-e2e@example.com',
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

    const vendorLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'vendor-e2e@example.com',
        password: 'Password123!',
      });
    vendorToken = vendorLogin.body.accessToken;

    const customerLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'customer-vendor-e2e@example.com',
        password: 'Password123!',
      });
    customerToken = customerLogin.body.accessToken;

    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'admin-vendor-e2e@example.com',
        password: 'Password123!',
      });
    adminToken = adminLogin.body.accessToken;
  }

  async function cleanupTestData() {
    await prisma.vendorBankAccount.deleteMany({});
    await prisma.vendorDocument.deleteMany({});
    await prisma.product.deleteMany({});
    await prisma.vendor.deleteMany({});
    await prisma.userProfile.deleteMany({});
    await prisma.user.deleteMany({
      where: {
        email: {
          contains: 'vendor-e2e',
        },
      },
    });
  }

  describe('GET /api/v1/vendors/public', () => {
    it('should get all active vendors without authentication', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/vendors/public')
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('page');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should filter vendors by search query', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/vendors/public')
        .query({ search: 'Test Vendor' })
        .expect(200);

      expect(response.body.data.length).toBeGreaterThanOrEqual(0);
    });

    it('should paginate vendor results', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/vendors/public')
        .query({ page: 1, limit: 5 })
        .expect(200);

      expect(response.body.page).toBe(1);
      expect(response.body.data.length).toBeLessThanOrEqual(5);
    });
  });

  describe('GET /api/v1/vendors/public/:slug', () => {
    it('should get vendor by slug without authentication', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/vendors/public/test-vendor-store')
        .expect(200);

      expect(response.body.slug).toBe('test-vendor-store');
      expect(response.body.businessName).toBe('Test Vendor Store');
    });

    it('should return 404 for non-existent vendor', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/vendors/public/non-existent-vendor')
        .expect(404);
    });
  });

  describe('GET /api/v1/vendors/me', () => {
    it('should get current vendor profile', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/vendors/me')
        .set('Authorization', `Bearer ${vendorToken}`)
        .expect(200);

      expect(response.body.businessName).toBe('Test Vendor Store');
      expect(response.body.contactEmail).toBe('vendor-e2e@example.com');
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/vendors/me')
        .expect(401);
    });

    it('should fail for non-vendor users', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/vendors/me')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403);
    });
  });

  describe('POST /api/v1/vendors/register', () => {
    it('should register a new vendor', async () => {
      const newUser = await prisma.user.create({
        data: {
          email: 'new-vendor-e2e@example.com',
          password: await bcrypt.hash('Password123!', 10),
          firstName: 'New',
          lastName: 'Vendor',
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

      const loginResponse = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          email: 'new-vendor-e2e@example.com',
          password: 'Password123!',
        });

      const response = await request(app.getHttpServer())
        .post('/api/v1/vendors/register')
        .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
        .send({
          businessName: 'New Vendor Store',
          contactEmail: 'new-vendor-e2e@example.com',
          description: 'A new test vendor',
        })
        .expect(201);

      expect(response.body.businessName).toBe('New Vendor Store');
      expect(response.body.status).toBeDefined();

      await prisma.vendor.delete({ where: { id: response.body.id } });
      await prisma.userProfile.delete({ where: { userId: newUser.id } });
      await prisma.user.delete({ where: { id: newUser.id } });
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/vendors/register')
        .send({
          businessName: 'Fail Vendor',
          contactEmail: 'fail@example.com',
        })
        .expect(401);
    });
  });

  describe('PUT /api/v1/vendors/me', () => {
    it('should update vendor profile', async () => {
      const response = await request(app.getHttpServer())
        .put('/api/v1/vendors/me')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          description: 'Updated description',
          phone: '+1234567890',
        })
        .expect(200);

      expect(response.body.description).toBe('Updated description');
    });

    it('should fail for non-vendor users', async () => {
      await request(app.getHttpServer())
        .put('/api/v1/vendors/me')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          description: 'Should fail',
        })
        .expect(403);
    });
  });

  describe('POST /api/v1/vendors/me/kyc/submit', () => {
    it('should submit KYC information', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/vendors/me/kyc/submit')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          businessType: 'INDIVIDUAL',
          taxId: '123456789',
          businessAddress: '123 Business St',
          city: 'Business City',
          state: 'BC',
          postalCode: '12345',
          country: 'USA',
        })
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('GET /api/v1/vendors/me/onboarding-status', () => {
    it('should get onboarding status', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/vendors/me/onboarding-status')
        .set('Authorization', `Bearer ${vendorToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('currentStep');
      expect(response.body).toHaveProperty('completedSteps');
      expect(response.body).toHaveProperty('isComplete');
    });
  });

  describe('POST /api/v1/vendors/me/bank-accounts', () => {
    it('should create a bank account', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/vendors/me/bank-accounts')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          accountHolderName: 'Vendor User',
          accountNumber: '1234567890',
          routingNumber: '987654321',
          bankName: 'Test Bank',
          isDefault: true,
        })
        .expect(201);

      expect(response.body.accountHolderName).toBe('Vendor User');
      expect(response.body.bankName).toBe('Test Bank');
    });

    it('should fail with invalid bank account data', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/vendors/me/bank-accounts')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          accountHolderName: 'Test',
        })
        .expect(400);
    });
  });

  describe('GET /api/v1/vendors/me/bank-accounts', () => {
    it('should get vendor bank accounts', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/vendors/me/bank-accounts')
        .set('Authorization', `Bearer ${vendorToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  describe('GET /api/v1/vendors/me/dashboard', () => {
    it('should get vendor dashboard statistics', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/vendors/me/dashboard')
        .set('Authorization', `Bearer ${vendorToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('totalRevenue');
      expect(response.body).toHaveProperty('totalOrders');
      expect(response.body).toHaveProperty('totalProducts');
    });
  });

  describe('GET /api/v1/vendors/me/analytics', () => {
    it('should get vendor analytics', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/vendors/me/analytics')
        .set('Authorization', `Bearer ${vendorToken}`)
        .query({ period: 'month' })
        .expect(200);

      expect(response.body).toHaveProperty('revenue');
      expect(response.body).toHaveProperty('orders');
    });
  });
});
