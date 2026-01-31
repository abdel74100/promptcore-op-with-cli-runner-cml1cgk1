import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { WorkerModule } from './worker.module';

async function bootstrap() {
  const logger = new Logger('WorkerBootstrap');

  try {
    const app = await NestFactory.createApplicationContext(WorkerModule, {
      logger: ['error', 'warn', 'log', 'debug', 'verbose'],
    });

    logger.log('Worker application started successfully');
    logger.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    logger.log(`Redis Host: ${process.env.REDIS_HOST || 'localhost'}`);

    process.on('SIGTERM', async () => {
      logger.log('SIGTERM signal received: closing worker gracefully');
      await app.close();
      process.exit(0);
    });

    process.on('SIGINT', async () => {
      logger.log('SIGINT signal received: closing worker gracefully');
      await app.close();
      process.exit(0);
    });

    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception:', error);
      process.exit(1);
    });

    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
      process.exit(1);
    });
  } catch (error) {
    logger.error('Failed to start worker application:', error);
    process.exit(1);
  }
}

bootstrap();
