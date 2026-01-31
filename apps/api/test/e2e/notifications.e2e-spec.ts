import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import * as bcrypt from 'bcrypt';
import { UserRole, UserStatus, NotificationStatus } from '@prisma/client';

describe('Notifications Endpoints (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let authToken: string;
  let userId: string;
  let notificationId: string;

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
        email: 'notifications-test@example.com',
        password: hashedPassword,
        firstName: 'Test',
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
    userId = user.id;

    const notification = await prisma.notification.create({
      data: {
        userId: user.id,
        type: 'ORDER_UPDATE',
        title: 'Order Shipped',
        message: 'Your order has been shipped',
        isRead: false,
      },
    });
    notificationId = notification.id;

    await prisma.notification.create({
      data: {
        userId: user.id,
        type: 'PROMOTION',
        title: 'Special Offer',
        message: 'Get 20% off',
        isRead: true,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'notifications-test@example.com',
        password: 'Password123!',
      });

    authToken = loginResponse.body.accessToken;
  }

  async function cleanupTestData() {
    await prisma.notification.deleteMany({
      where: { userId },
    });
    await prisma.userProfile.deleteMany({});
    await prisma.user.deleteMany({
      where: {
        email: {
          contains: 'notifications-test',
        },
      },
    });
  }

  describe('GET /api/v1/notifications', () => {
    it('should get all user notifications', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/notifications')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
    });

    it('should filter by unread status', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/notifications?isRead=false')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data.every((n: any) => !n.isRead)).toBe(true);
    });

    it('should paginate notifications', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/notifications?page=1&limit=1')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data.length).toBeLessThanOrEqual(1);
      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('page');
    });

    it('should fail without authentication', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/notifications')
        .expect(401);
    });
  });

  describe('GET /api/v1/notifications/unread', () => {
    it('should get only unread notifications', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/notifications/unread')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.every((n: any) => !n.isRead)).toBe(true);
    });
  });

  describe('GET /api/v1/notifications/stats', () => {
    it('should get notification statistics', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/notifications/stats')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('unread');
      expect(response.body).toHaveProperty('read');
      expect(typeof response.body.unread).toBe('number');
    });
  });

  describe('GET /api/v1/notifications/:id', () => {
    it('should get notification by ID', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/notifications/${notificationId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id', notificationId);
      expect(response.body).toHaveProperty('title');
      expect(response.body).toHaveProperty('message');
    });

    it('should fail with invalid notification ID', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/notifications/invalid-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);
    });
  });

  describe('POST /api/v1/notifications/:id/read', () => {
    it('should mark notification as read', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/notifications/${notificationId}/read`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('isRead', true);
    });
  });

  describe('POST /api/v1/notifications/:id/unread', () => {
    it('should mark notification as unread', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/notifications/${notificationId}/unread`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('isRead', false);
    });
  });

  describe('POST /api/v1/notifications/read-all', () => {
    it('should mark all notifications as read', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/notifications/read-all')
        .set('Authorization', `Bearer ${authToken}`)
        .send({})
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('count');
      expect(typeof response.body.count).toBe('number');
    });
  });

  describe('DELETE /api/v1/notifications/:id', () => {
    it('should delete notification', async () => {
      const newNotification = await prisma.notification.create({
        data: {
          userId,
          type: 'SYSTEM',
          title: 'To Delete',
          message: 'Delete me',
          isRead: true,
        },
      });

      await request(app.getHttpServer())
        .delete(`/api/v1/notifications/${newNotification.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(204);

      const deleted = await prisma.notification.findUnique({
        where: { id: newNotification.id },
      });

      expect(deleted).toBeNull();
    });
  });

  describe('DELETE /api/v1/notifications/read/clear', () => {
    it('should delete all read notifications', async () => {
      await prisma.notification.create({
        data: {
          userId,
          type: 'SYSTEM',
          title: 'Read Notification',
          message: 'This is read',
          isRead: true,
        },
      });

      const response = await request(app.getHttpServer())
        .delete('/api/v1/notifications/read/clear')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('count');
    });
  });

  describe('PATCH /api/v1/notifications/:id', () => {
    it('should update notification', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/notifications/${notificationId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ isRead: true })
        .expect(200);

      expect(response.body).toHaveProperty('isRead', true);
    });
  });
});
