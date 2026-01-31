import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_FILTER, APP_INTERCEPTOR, APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './auth/guards';
import { 
  AllExceptionsFilter, 
  PrismaExceptionFilter,
  ValidationExceptionFilter,
} from './common/filters';
import { 
  TransformInterceptor, 
  LoggingInterceptor,
  TimeoutInterceptor,
  ErrorLoggingInterceptor,
} from './common/interceptors';
import {
  ErrorHandlingMiddleware,
  ErrorContextMiddleware,
  RequestContextMiddleware,
} from './common/middleware';
import { ErrorHandlingModule } from './common/error-handling.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { VendorsModule } from './vendors/vendors.module';
import { CategoriesModule } from './categories/categories.module';
import { ProductsModule } from './products/products.module';
import { CartModule } from './cart/cart.module';
import { OrdersModule } from './orders/orders.module';
import { PaymentsModule } from './payments/payments.module';
import { SearchModule } from './search/search.module';
import {
  appConfig,
  databaseConfig,
  jwtConfig,
  stripeConfig,
  meilisearchConfig,
  s3Config,
  emailConfig,
} from './config';

@Module({
  imports: [
    // Global configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      load: [
        appConfig,
        databaseConfig,
        jwtConfig,
        stripeConfig,
        meilisearchConfig,
        s3Config,
        emailConfig,
      ],
    }),
    
    // Rate limiting
    ThrottlerModule.forRoot([
      {
        ttl: parseInt(process.env.RATE_LIMIT_TTL || '60000', 10),
        limit: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
      },
    ]),
    
    // Core modules
    ErrorHandlingModule, // Global error handling
    PrismaModule,
    HealthModule,
    
    // Feature modules
    AuthModule,
    UsersModule,
    VendorsModule,
    CategoriesModule,
    ProductsModule,
    CartModule,
    OrdersModule,
    PaymentsModule,
    SearchModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    
    // Global guards
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    
    // Exception filters (order matters - most specific first)
    {
      provide: APP_FILTER,
      useClass: ValidationExceptionFilter,
    },
    {
      provide: APP_FILTER,
      useClass: PrismaExceptionFilter,
    },
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    
    // Interceptors (order matters - execution order)
    {
      provide: APP_INTERCEPTOR,
      useClass: ErrorLoggingInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: TimeoutInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformInterceptor,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply error handling middleware to all routes
    consumer
      .apply(
        ErrorHandlingMiddleware,
        ErrorContextMiddleware,
        RequestContextMiddleware,
      )
      .forRoutes('*');
  }
}
