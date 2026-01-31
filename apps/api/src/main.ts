import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { AppModule } from './app.module';
import { setupSwagger } from './config/swagger.setup';
import { AllExceptionsFilter } from './common/filters';
import { LoggingInterceptor, TimeoutInterceptor, TransformInterceptor } from './common/interceptors';
import fastifyHelmet from '@fastify/helmet';
import fastifyCompress from '@fastify/compress';
import fastifyCors from '@fastify/cors';
import fastifyMultipart from '@fastify/multipart';

async function bootstrap() {
  const fastifyAdapter = new FastifyAdapter({
    logger: process.env.NODE_ENV !== 'production',
    trustProxy: true,
    bodyLimit: 10 * 1024 * 1024, // 10MB
    requestIdHeader: 'x-request-id',
    requestIdLogLabel: 'requestId',
    genReqId: (req) => {
      return req.headers['x-request-id'] || `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    },
  });

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    fastifyAdapter,
    {
      logger: ['error', 'warn', 'log', 'debug', 'verbose'],
      bufferLogs: true,
    },
  );

  // Security - Helmet middleware
  await app.register(fastifyHelmet, {
    contentSecurityPolicy: process.env.NODE_ENV === 'production',
  });

  // Compression
  await app.register(fastifyCompress, {
    encodings: ['gzip', 'deflate'],
  });

  // Multipart support for file uploads
  await app.register(fastifyMultipart, {
    limits: {
      fieldNameSize: 100,
      fieldSize: 100,
      fields: 10,
      fileSize: 10 * 1024 * 1024, // 10MB
      files: 5,
      headerPairs: 2000,
    },
  });

  // CORS
  await app.register(fastifyCors, {
    origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'X-Request-ID',
    ],
    exposedHeaders: ['X-Total-Count', 'X-Page', 'X-Per-Page', 'X-Request-ID'],
  });

  // Global prefix
  app.setGlobalPrefix('api');

  // API Versioning
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  // Global validation pipe with detailed error messages
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
      disableErrorMessages: false, // Always show validation errors
      validationError: {
        target: false, // Don't expose the entire object
        value: false,  // Don't expose the value
      },
      exceptionFactory: (errors) => {
        const formattedErrors = errors.map((error) => ({
          field: error.property,
          constraints: error.constraints,
          children: error.children,
        }));
        
        return new ValidationPipe().createExceptionFactory()(errors);
      },
    }),
  );

  // Global exception filter (catches all exceptions)
  app.useGlobalFilters(new AllExceptionsFilter());

  // Global interceptors
  app.useGlobalInterceptors(
    new LoggingInterceptor(),
    new TimeoutInterceptor(parseInt(process.env.REQUEST_TIMEOUT || '30000', 10)),
    new TransformInterceptor(),
  );

  // Setup Swagger/OpenAPI documentation
  setupSwagger(app);

  // Graceful shutdown handlers
  const signals = ['SIGTERM', 'SIGINT'];
  signals.forEach((signal) => {
    process.on(signal, async () => {
      console.log(`\n📛 Received ${signal}, closing application gracefully...`);
      try {
        await app.close();
        console.log('✅ Application closed successfully');
        process.exit(0);
      } catch (error) {
        console.error('❌ Error during shutdown:', error);
        process.exit(1);
      }
    });
  });

  // Unhandled rejection handler
  process.on('unhandledRejection', (reason, promise) => {
    console.error('⚠️ Unhandled Rejection at:', promise, 'reason:', reason);
  });

  // Uncaught exception handler
  process.on('uncaughtException', (error) => {
    console.error('⚠️ Uncaught Exception:', error);
    process.exit(1);
  });

  const port = process.env.PORT || 3001;
  const host = process.env.HOST || '0.0.0.0';

  await app.listen(port, host);

  console.log(`
🚀 Application is running!
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📡 Server:        http://localhost:${port}
📚 API Docs:      http://localhost:${port}/api/docs
📄 OpenAPI JSON:  http://localhost:${port}/api/docs-json
📄 OpenAPI YAML:  http://localhost:${port}/api/docs-yaml
🏥 Health Check:  http://localhost:${port}/api/health
🏥 Ping:          http://localhost:${port}/api/health/ping
🔒 Environment:   ${process.env.NODE_ENV || 'development'}
⏱️  Timeout:       ${process.env.REQUEST_TIMEOUT || '30000'}ms
⚡ Powered by:    Fastify + NestJS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  `);
}

bootstrap().catch((error) => {
  console.error('❌ Error starting application:', error);
  process.exit(1);
});
