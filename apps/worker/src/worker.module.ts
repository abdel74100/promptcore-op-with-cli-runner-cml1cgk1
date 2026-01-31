import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { PrismaModule } from './prisma/prisma.module';
import { QueueModule } from './queues/queue.module';
import {
  appConfig,
  databaseConfig,
  redisConfig,
  emailConfig,
  s3Config,
  stripeConfig,
} from './config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      load: [
        appConfig,
        databaseConfig,
        redisConfig,
        emailConfig,
        s3Config,
        stripeConfig,
      ],
    }),
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
        password: process.env.REDIS_PASSWORD || undefined,
        db: parseInt(process.env.REDIS_DB || '0', 10),
        retryStrategy: (times: number) => {
          const delay = Math.min(times * 50, 2000);
          return delay;
        },
        maxRetriesPerRequest: 3,
        enableReadyCheck: true,
        enableOfflineQueue: true,
        lazyConnect: false,
        keepAlive: 30000,
        connectTimeout: 10000,
      },
      defaultJobOptions: {
        attempts: parseInt(process.env.QUEUE_JOB_ATTEMPTS || '3', 10),
        backoff: {
          type: 'exponential',
          delay: parseInt(process.env.QUEUE_BACKOFF_DELAY || '1000', 10),
        },
        removeOnComplete: {
          age: parseInt(process.env.QUEUE_COMPLETED_AGE || '86400', 10), // 24 hours
          count: parseInt(process.env.QUEUE_COMPLETED_COUNT || '1000', 10),
        },
        removeOnFail: {
          age: parseInt(process.env.QUEUE_FAILED_AGE || '604800', 10), // 7 days
        },
      },
    }),
    PrismaModule,
    QueueModule,
  ],
})
export class WorkerModule {}
