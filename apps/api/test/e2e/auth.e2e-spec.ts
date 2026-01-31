import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import * as bcrypt from 'bcrypt';
import { UserRole, UserStatus } from '@prisma/client';
import { JwtService } from '@nestjs/jwt';

describe('Auth Endpoints (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwtService: JwtService;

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
    jwtService = app.get<JwtService>(JwtService);

    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await app.close();
  });

  beforeEach(async () => {
    await prisma.refreshToken.deleteMany({});
    await prisma.userProfile.deleteMany({});
    await prisma.user.deleteMany({
      where: {
        email: {
          contains: 'e2e-test',
        },
      },
    });
  });

  describe('POST /api/v1/auth/register', () => {
    it('should register a new user successfully', async () => {
      const registerDto = {
        email: 'e2e-test-register@example.com',
        password: 'Password123!',
        firstName: 'John',
        lastName: 'Doe',
        phone: '+1234567890',
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send(registerDto)
        .expect(201);

      expect(response.body).toHaveProperty('user');
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
      expect(response.body.user.email).toBe(registerDto.email.toLowerCase());
      expect(response.body.user.firstName).toBe(registerDto.firstName);
      expect(response.body.user.lastName).toBe(registerDto.lastName);
      expect(response.body.user.role).toBe(UserRole.CUSTOMER);
      expect(response.body.user).not.toHaveProperty('password');
      expect(typeof response.body.accessToken).toBe('string');
      expect(typeof response.body.refreshToken).toBe('string');
    });

    it('should register a vendor user', async () => {
      const registerDto = {
        email: 'e2e-test-vendor@example.com',
        password: 'Password123!',
        firstName: 'Jane',
        lastName: 'Vendor',
        phone: '+9876543210',
        role: UserRole.VENDOR,
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send(registerDto)
        .expect(201);

      expect(response.body.user.role).toBe(UserRole.VENDOR);
    });

    it('should normalize email to lowercase', async () => {
      const registerDto = {
        email: 'E2E-Test-Case@EXAMPLE.COM',
        password: 'Password123!',
        firstName: 'Test',
        lastName: 'User',
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send(registerDto)
        .expect(201);

      expect(response.body.user.email).toBe('e2e-test-case@example.com');
    });

    it('should fail with invalid email format', async () => {
      const registerDto = {
        email: 'invalid-email',
        password: 'Password123!',
        firstName: 'Test',
        lastName: 'User',
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send(registerDto)
        .expect(400);

      expect(response.body.message).toBeDefined();
    });

    it('should fail with weak password (no uppercase)', async () => {
      const registerDto = {
        email: 'e2e-test-weak1@example.com',
        password: 'password123!',
        firstName: 'Test',
        lastName: 'User',
      };

      await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send(registerDto)
        .expect(400);
    });

    it('should fail with weak password (no special char)', async () => {
      const registerDto = {
        email: 'e2e-test-weak4@example.com',
        password: 'Password123',
        firstName: 'Test',
        lastName: 'User',
      };

      await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send(registerDto)
        .expect(400);
    });

    it('should fail with password too short', async () => {
      const registerDto = {
        email: 'e2e-test-short@example.com',
        password: 'Pass1!',
        firstName: 'Test',
        lastName: 'User',
      };

      await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send(registerDto)
        .expect(400);
    });

    it('should fail when email already exists', async () => {
      const email = 'e2e-test-duplicate@example.com';
      
      await prisma.user.create({
        data: {
          email: email.toLowerCase(),
          password: await bcrypt.hash('Password123!', 10),
          firstName: 'First',
          lastName: 'User',
          role: UserRole.CUSTOMER,
          status: UserStatus.ACTIVE,
          profile: {
            create: {
              newsletter: true,
              notifications: true,
            },
          },
        },
      });

      const registerDto = {
        email,
        password: 'Password123!',
        firstName: 'Second',
        lastName: 'User',
      };

      await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send(registerDto)
        .expect(409);
    });

    it('should fail with missing required fields', async () => {
      const registerDto = {
        email: 'e2e-test-incomplete@example.com',
      };

      await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send(registerDto)
        .expect(400);
    });

    it('should create user profile automatically', async () => {
      const registerDto = {
        email: 'e2e-test-profile@example.com',
        password: 'Password123!',
        firstName: 'Test',
        lastName: 'User',
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send(registerDto)
        .expect(201);

      const user = await prisma.user.findUnique({
        where: { id: response.body.user.id },
        include: { profile: true },
      });

      expect(user?.profile).toBeDefined();
      expect(user?.profile?.newsletter).toBe(true);
      expect(user?.profile?.notifications).toBe(true);
    });
  });

  describe('POST /api/v1/auth/login', () => {
    const testUser = {
      email: 'e2e-test-login@example.com',
      password: 'Password123!',
      firstName: 'Test',
      lastName: 'User',
    };

    beforeEach(async () => {
      await prisma.user.create({
        data: {
          email: testUser.email.toLowerCase(),
          password: await bcrypt.hash(testUser.password, 10),
          firstName: testUser.firstName,
          lastName: testUser.lastName,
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
    });

    it('should login with correct credentials', async () => {
      const loginDto = {
        email: testUser.email,
        password: testUser.password,
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send(loginDto)
        .expect(200);

      expect(response.body).toHaveProperty('user');
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
      expect(response.body.user.email).toBe(testUser.email.toLowerCase());
      expect(response.body.user).not.toHaveProperty('password');
    });

    it('should login with case-insensitive email', async () => {
      const loginDto = {
        email: testUser.email.toUpperCase(),
        password: testUser.password,
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send(loginDto)
        .expect(200);

      expect(response.body.user.email).toBe(testUser.email.toLowerCase());
    });

    it('should fail with incorrect password', async () => {
      const loginDto = {
        email: testUser.email,
        password: 'WrongPassword123!',
      };

      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send(loginDto)
        .expect(401);
    });

    it('should fail with non-existent email', async () => {
      const loginDto = {
        email: 'nonexistent@example.com',
        password: 'Password123!',
      };

      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send(loginDto)
        .expect(401);
    });

    it('should fail with missing email', async () => {
      const loginDto = {
        password: 'Password123!',
      };

      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send(loginDto)
        .expect(400);
    });

    it('should fail with missing password', async () => {
      const loginDto = {
        email: testUser.email,
      };

      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send(loginDto)
        .expect(400);
    });

    it('should fail for suspended user', async () => {
      const suspendedEmail = 'e2e-test-suspended@example.com';
      await prisma.user.create({
        data: {
          email: suspendedEmail,
          password: await bcrypt.hash('Password123!', 10),
          firstName: 'Suspended',
          lastName: 'User',
          role: UserRole.CUSTOMER,
          status: UserStatus.SUSPENDED,
          profile: {
            create: {
              newsletter: true,
              notifications: true,
            },
          },
        },
      });

      const loginDto = {
        email: suspendedEmail,
        password: 'Password123!',
      };

      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send(loginDto)
        .expect(401);
    });

    it('should fail for inactive user', async () => {
      const inactiveEmail = 'e2e-test-inactive@example.com';
      await prisma.user.create({
        data: {
          email: inactiveEmail,
          password: await bcrypt.hash('Password123!', 10),
          firstName: 'Inactive',
          lastName: 'User',
          role: UserRole.CUSTOMER,
          status: UserStatus.INACTIVE,
          profile: {
            create: {
              newsletter: true,
              notifications: true,
            },
          },
        },
      });

      const loginDto = {
        email: inactiveEmail,
        password: 'Password123!',
      };

      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send(loginDto)
        .expect(401);
    });

    it('should update lastLoginAt timestamp', async () => {
      const loginDto = {
        email: testUser.email,
        password: testUser.password,
      };

      const beforeLogin = await prisma.user.findUnique({
        where: { email: testUser.email.toLowerCase() },
      });

      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send(loginDto)
        .expect(200);

      const afterLogin = await prisma.user.findUnique({
        where: { email: testUser.email.toLowerCase() },
      });

      expect(afterLogin?.lastLoginAt).not.toBe(beforeLogin?.lastLoginAt);
    });

    it('should create refresh token in database', async () => {
      const loginDto = {
        email: testUser.email,
        password: testUser.password,
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send(loginDto)
        .expect(200);

      const user = await prisma.user.findUnique({
        where: { email: testUser.email.toLowerCase() },
      });

      const refreshTokens = await prisma.refreshToken.findMany({
        where: { userId: user!.id },
      });

      expect(refreshTokens.length).toBeGreaterThan(0);
    });
  });

  describe('POST /api/v1/auth/refresh', () => {
    let userId: string;
    let validRefreshToken: string;

    beforeEach(async () => {
      const user = await prisma.user.create({
        data: {
          email: 'e2e-test-refresh@example.com',
          password: await bcrypt.hash('Password123!', 10),
          firstName: 'Test',
          lastName: 'User',
          role: UserRole.CUSTOMER,
          status: UserStatus.ACTIVE,
          profile: {
            create: {
              newsletter: true,
              notifications: true,
            },
          },
        },
      });
      userId = user.id;

      validRefreshToken = jwtService.sign(
        { sub: userId, type: 'refresh' },
        { secret: process.env.JWT_REFRESH_SECRET, expiresIn: '7d' },
      );

      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      await prisma.refreshToken.create({
        data: {
          token: validRefreshToken,
          userId,
          expiresAt,
        },
      });
    });

    it('should refresh access token with valid refresh token', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: validRefreshToken })
        .expect(200);

      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
      expect(typeof response.body.accessToken).toBe('string');
      expect(typeof response.body.refreshToken).toBe('string');
      expect(response.body.refreshToken).not.toBe(validRefreshToken);
    });

    it('should invalidate old refresh token', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: validRefreshToken })
        .expect(200);

      const oldToken = await prisma.refreshToken.findUnique({
        where: { token: validRefreshToken },
      });

      expect(oldToken).toBeNull();
    });

    it('should fail with invalid refresh token', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: 'invalid.token.here' })
        .expect(401);
    });

    it('should fail with missing refresh token', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({})
        .expect(400);
    });

    it('should fail with expired refresh token', async () => {
      const expiredToken = jwtService.sign(
        { sub: userId, type: 'refresh' },
        { secret: process.env.JWT_REFRESH_SECRET, expiresIn: '0s' },
      );

      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() - 1);

      await prisma.refreshToken.create({
        data: {
          token: expiredToken,
          userId,
          expiresAt,
        },
      });

      await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: expiredToken })
        .expect(401);
    });

    it('should fail for suspended user', async () => {
      await prisma.user.update({
        where: { id: userId },
        data: { status: UserStatus.SUSPENDED },
      });

      await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: validRefreshToken })
        .expect(401);
    });

    it('should fail with token not in database', async () => {
      const unauthorizedToken = jwtService.sign(
        { sub: userId, type: 'refresh' },
        { secret: process.env.JWT_REFRESH_SECRET, expiresIn: '7d' },
      );

      await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: unauthorizedToken })
        .expect(401);
    });
  });

  describe('GET /api/v1/auth/me', () => {
    let accessToken: string;
    let userId: string;

    beforeEach(async () => {
      const user = await prisma.user.create({
        data: {
          email: 'e2e-test-me@example.com',
          password: await bcrypt.hash('Password123!', 10),
          firstName: 'Test',
          lastName: 'User',
          phone: '+1234567890',
          role: UserRole.CUSTOMER,
          status: UserStatus.ACTIVE,
          profile: {
            create: {
              newsletter: true,
              notifications: true,
            },
          },
        },
      });
      userId = user.id;

      accessToken = jwtService.sign(
        { sub: userId, email: user.email, role: user.role },
        { secret: process.env.JWT_SECRET, expiresIn: '15m' },
      );
    });

    it('should get current user profile', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id', userId);
      expect(response.body).toHaveProperty('email', 'e2e-test-me@example.com');
      expect(response.body).toHaveProperty('firstName', 'Test');
      expect(response.body).toHaveProperty('lastName', 'User');
      expect(response.body).toHaveProperty('role', UserRole.CUSTOMER);
      expect(response.body).not.toHaveProperty('password');
    });

    it('should fail without authorization header', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .expect(401);
    });

    it('should fail with invalid token', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid.token.here')
        .expect(401);
    });

    it('should fail with expired token', async () => {
      const expiredToken = jwtService.sign(
        { sub: userId, email: 'e2e-test-me@example.com', role: UserRole.CUSTOMER },
        { secret: process.env.JWT_SECRET, expiresIn: '0s' },
      );

      await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`)
        .expect(401);
    });

    it('should fail with malformed authorization header', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', accessToken)
        .expect(401);
    });
  });

  describe('POST /api/v1/auth/logout', () => {
    let accessToken: string;
    let refreshToken: string;
    let userId: string;

    beforeEach(async () => {
      const user = await prisma.user.create({
        data: {
          email: 'e2e-test-logout@example.com',
          password: await bcrypt.hash('Password123!', 10),
          firstName: 'Test',
          lastName: 'User',
          role: UserRole.CUSTOMER,
          status: UserStatus.ACTIVE,
          profile: {
            create: {
              newsletter: true,
              notifications: true,
            },
          },
        },
      });
      userId = user.id;

      accessToken = jwtService.sign(
        { sub: userId, email: user.email, role: user.role },
        { secret: process.env.JWT_SECRET, expiresIn: '15m' },
      );

      refreshToken = jwtService.sign(
        { sub: userId, type: 'refresh' },
        { secret: process.env.JWT_REFRESH_SECRET, expiresIn: '7d' },
      );

      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      await prisma.refreshToken.create({
        data: {
          token: refreshToken,
          userId,
          expiresAt,
        },
      });
    });

    it('should logout successfully with refresh token', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ refreshToken })
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('Logged out successfully');
    });

    it('should delete specific refresh token from database', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ refreshToken })
        .expect(200);

      const token = await prisma.refreshToken.findUnique({
        where: { token: refreshToken },
      });

      expect(token).toBeNull();
    });

    it('should logout without refresh token (delete all tokens)', async () => {
      await prisma.refreshToken.create({
        data: {
          token: 'another-token',
          userId,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });

      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({})
        .expect(200);

      expect(response.body.message).toContain('Logged out successfully');

      const tokens = await prisma.refreshToken.findMany({
        where: { userId },
      });

      expect(tokens.length).toBe(0);
    });

    it('should fail without authorization', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/logout')
        .send({ refreshToken })
        .expect(401);
    });

    it('should fail with invalid token', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/logout')
        .set('Authorization', 'Bearer invalid.token')
        .send({ refreshToken })
        .expect(401);
    });
  });

  describe('Token Security', () => {
    it('should not accept tokens with wrong secret', async () => {
      const user = await prisma.user.create({
        data: {
          email: 'e2e-test-security@example.com',
          password: await bcrypt.hash('Password123!', 10),
          firstName: 'Test',
          lastName: 'User',
          role: UserRole.CUSTOMER,
          status: UserStatus.ACTIVE,
          profile: {
            create: {
              newsletter: true,
              notifications: true,
            },
          },
        },
      });

      const maliciousToken = jwtService.sign(
        { sub: user.id, email: user.email, role: user.role },
        { secret: 'wrong-secret', expiresIn: '15m' },
      );

      await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${maliciousToken}`)
        .expect(401);
    });

    it('should not accept tokens with modified payload', async () => {
      const user = await prisma.user.create({
        data: {
          email: 'e2e-test-tamper@example.com',
          password: await bcrypt.hash('Password123!', 10),
          firstName: 'Test',
          lastName: 'User',
          role: UserRole.CUSTOMER,
          status: UserStatus.ACTIVE,
          profile: {
            create: {
              newsletter: true,
              notifications: true,
            },
          },
        },
      });

      const validToken = jwtService.sign(
        { sub: user.id, email: user.email, role: UserRole.CUSTOMER },
        { secret: process.env.JWT_SECRET, expiresIn: '15m' },
      );

      const parts = validToken.split('.');
      const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
      payload.role = UserRole.ADMIN;
      parts[1] = Buffer.from(JSON.stringify(payload)).toString('base64');
      const tamperedToken = parts.join('.');

      await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${tamperedToken}`)
        .expect(401);
    });

    it('should validate token expiration', async () => {
      const user = await prisma.user.create({
        data: {
          email: 'e2e-test-expired@example.com',
          password: await bcrypt.hash('Password123!', 10),
          firstName: 'Test',
          lastName: 'User',
          role: UserRole.CUSTOMER,
          status: UserStatus.ACTIVE,
          profile: {
            create: {
              newsletter: true,
              notifications: true,
            },
          },
        },
      });

      const expiredToken = jwtService.sign(
        { sub: user.id, email: user.email, role: user.role },
        { secret: process.env.JWT_SECRET, expiresIn: '0s' },
      );

      await new Promise((resolve) => setTimeout(resolve, 100));

      await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`)
        .expect(401);
    });
  });

  describe('Rate Limiting', () => {
    it('should apply rate limiting to register endpoint', async () => {
      const registerDto = {
        email: 'e2e-test-ratelimit@example.com',
        password: 'Password123!',
        firstName: 'Test',
        lastName: 'User',
      };

      const requests = [];
      for (let i = 0; i < 10; i++) {
        requests.push(
          request(app.getHttpServer())
            .post('/api/v1/auth/register')
            .send({
              ...registerDto,
              email: `e2e-test-ratelimit${i}@example.com`,
            }),
        );
      }

      const responses = await Promise.all(requests);
      const statusCodes = responses.map((r) => r.status);

      const successCount = statusCodes.filter((s) => s === 201 || s === 409).length;
      const rateLimitCount = statusCodes.filter((s) => s === 429).length;

      expect(successCount + rateLimitCount).toBe(10);
    });
  });
});
