import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import * as bcrypt from 'bcrypt';
import { UserRole, UserStatus } from '@prisma/client';

describe('User Addresses Endpoints (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let authToken: string;
  let userId: string;
  let addressId: string;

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
        email: 'address-test@example.com',
        password: hashedPassword,
        firstName: 'Address',
        lastName: 'Tester',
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

    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'address-test@example.com',
        password: 'Password123!',
      });

    authToken = loginResponse.body.accessToken;
  }

  async function cleanupTestData() {
    await prisma.address.deleteMany({});
    await prisma.userProfile.deleteMany({});
    await prisma.user.deleteMany({
      where: { email: 'address-test@example.com' },
    });
  }

  describe('POST /api/v1/users/me/addresses', () => {
    it('should create a new address', async () => {
      const createAddressDto = {
        firstName: 'John',
        lastName: 'Doe',
        addressLine1: '123 Main Street',
        addressLine2: 'Apt 4B',
        city: 'New York',
        state: 'NY',
        postalCode: '10001',
        country: 'USA',
        phone: '+1234567890',
        isDefault: true,
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/users/me/addresses')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createAddressDto)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.firstName).toBe(createAddressDto.firstName);
      expect(response.body.lastName).toBe(createAddressDto.lastName);
      expect(response.body.addressLine1).toBe(createAddressDto.addressLine1);
      expect(response.body.city).toBe(createAddressDto.city);
      expect(response.body.isDefault).toBe(true);
      addressId = response.body.id;
    });

    it('should fail without authentication', async () => {
      const createAddressDto = {
        firstName: 'Jane',
        lastName: 'Smith',
        addressLine1: '456 Oak Avenue',
        city: 'Boston',
        state: 'MA',
        postalCode: '02101',
        country: 'USA',
      };

      await request(app.getHttpServer())
        .post('/api/v1/users/me/addresses')
        .send(createAddressDto)
        .expect(401);
    });

    it('should validate required fields', async () => {
      const incompleteDto = {
        firstName: 'John',
      };

      await request(app.getHttpServer())
        .post('/api/v1/users/me/addresses')
        .set('Authorization', `Bearer ${authToken}`)
        .send(incompleteDto)
        .expect(400);
    });

    it('should validate phone format', async () => {
      const invalidPhoneDto = {
        firstName: 'John',
        lastName: 'Doe',
        addressLine1: '789 Pine Road',
        city: 'Chicago',
        state: 'IL',
        postalCode: '60601',
        country: 'USA',
        phone: 'invalid-phone',
      };

      await request(app.getHttpServer())
        .post('/api/v1/users/me/addresses')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidPhoneDto)
        .expect(400);
    });

    it('should create non-default address when default exists', async () => {
      const createAddressDto = {
        firstName: 'Jane',
        lastName: 'Smith',
        addressLine1: '456 Second Street',
        city: 'Los Angeles',
        state: 'CA',
        postalCode: '90001',
        country: 'USA',
        phone: '+9876543210',
        isDefault: false,
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/users/me/addresses')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createAddressDto)
        .expect(201);

      expect(response.body.isDefault).toBe(false);
    });
  });

  describe('GET /api/v1/users/me/addresses', () => {
    it('should get all user addresses', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/users/me/addresses')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0]).toHaveProperty('id');
      expect(response.body[0]).toHaveProperty('firstName');
      expect(response.body[0]).toHaveProperty('addressLine1');
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/users/me/addresses')
        .expect(401);
    });
  });

  describe('GET /api/v1/users/me/addresses/:id', () => {
    it('should get address by id', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/users/me/addresses/${addressId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.id).toBe(addressId);
      expect(response.body).toHaveProperty('firstName');
      expect(response.body).toHaveProperty('addressLine1');
    });

    it('should return 404 for non-existent address', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/users/me/addresses/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/users/me/addresses/${addressId}`)
        .expect(401);
    });
  });

  describe('PUT /api/v1/users/me/addresses/:id', () => {
    it('should update address', async () => {
      const updateDto = {
        firstName: 'Updated',
        lastName: 'Name',
        city: 'Updated City',
        phone: '+1111111111',
      };

      const response = await request(app.getHttpServer())
        .put(`/api/v1/users/me/addresses/${addressId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateDto)
        .expect(200);

      expect(response.body.firstName).toBe(updateDto.firstName);
      expect(response.body.lastName).toBe(updateDto.lastName);
      expect(response.body.city).toBe(updateDto.city);
      expect(response.body.phone).toBe(updateDto.phone);
    });

    it('should return 404 for non-existent address', async () => {
      const updateDto = {
        firstName: 'Updated',
      };

      await request(app.getHttpServer())
        .put('/api/v1/users/me/addresses/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateDto)
        .expect(404);
    });

    it('should validate updated fields', async () => {
      const invalidUpdateDto = {
        phone: 'invalid-phone-format',
      };

      await request(app.getHttpServer())
        .put(`/api/v1/users/me/addresses/${addressId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidUpdateDto)
        .expect(400);
    });

    it('should fail without authentication', async () => {
      const updateDto = {
        firstName: 'Updated',
      };

      await request(app.getHttpServer())
        .put(`/api/v1/users/me/addresses/${addressId}`)
        .send(updateDto)
        .expect(401);
    });
  });

  describe('PATCH /api/v1/users/me/addresses/:id/default', () => {
    let secondAddressId: string;

    beforeAll(async () => {
      const address = await prisma.address.create({
        data: {
          userId,
          firstName: 'Second',
          lastName: 'Address',
          addressLine1: '999 Test Street',
          city: 'Test City',
          state: 'TC',
          postalCode: '99999',
          country: 'USA',
          isDefault: false,
        },
      });
      secondAddressId = address.id;
    });

    it('should set address as default', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/users/me/addresses/${secondAddressId}/default`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.isDefault).toBe(true);

      const oldDefault = await prisma.address.findUnique({
        where: { id: addressId },
      });
      expect(oldDefault?.isDefault).toBe(false);
    });

    it('should return 404 for non-existent address', async () => {
      await request(app.getHttpServer())
        .patch('/api/v1/users/me/addresses/non-existent-id/default')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .patch(`/api/v1/users/me/addresses/${addressId}/default`)
        .expect(401);
    });
  });

  describe('DELETE /api/v1/users/me/addresses/:id', () => {
    let addressToDeleteId: string;

    beforeEach(async () => {
      const address = await prisma.address.create({
        data: {
          userId,
          firstName: 'Delete',
          lastName: 'Me',
          addressLine1: '888 Delete Street',
          city: 'Delete City',
          state: 'DC',
          postalCode: '88888',
          country: 'USA',
          isDefault: false,
        },
      });
      addressToDeleteId = address.id;
    });

    it('should delete address', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/users/me/addresses/${addressToDeleteId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(204);

      const deleted = await prisma.address.findUnique({
        where: { id: addressToDeleteId },
      });
      expect(deleted).toBeNull();
    });

    it('should prevent deleting default address when others exist', async () => {
      const currentDefaultAddress = await prisma.address.findFirst({
        where: { userId, isDefault: true },
      });

      if (currentDefaultAddress) {
        await request(app.getHttpServer())
          .delete(`/api/v1/users/me/addresses/${currentDefaultAddress.id}`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(400);
      }
    });

    it('should return 404 for non-existent address', async () => {
      await request(app.getHttpServer())
        .delete('/api/v1/users/me/addresses/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/users/me/addresses/${addressToDeleteId}`)
        .expect(401);
    });
  });

  describe('GET /api/v1/users/me/addresses/default', () => {
    it('should get default address', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/users/me/addresses/default')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id');
      expect(response.body.isDefault).toBe(true);
    });

    it('should return 404 when no default address exists', async () => {
      await prisma.address.updateMany({
        where: { userId },
        data: { isDefault: false },
      });

      await request(app.getHttpServer())
        .get('/api/v1/users/me/addresses/default')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      await prisma.address.updateMany({
        where: { userId },
        data: { isDefault: true },
      });
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/users/me/addresses/default')
        .expect(401);
    });
  });
});
