import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { prisma, disconnectPrisma, checkDatabaseConnection } from '@ecommerce/database';

/**
 * PrismaService - NestJS integration with shared Prisma client
 * 
 * This service wraps the shared Prisma client from @ecommerce/database
 * and provides NestJS lifecycle hooks for connection management.
 */
@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  /**
   * Expose the Prisma client instance from the shared database package
   */
  get client() {
    return prisma;
  }

  /**
   * Initialize database connection on module startup
   */
  async onModuleInit() {
    try {
      await prisma.$connect();
      this.logger.log('Database connected successfully');
      
      // Perform health check
      const isHealthy = await checkDatabaseConnection();
      if (!isHealthy) {
        this.logger.warn('Database health check returned unhealthy status');
      }
    } catch (error) {
      this.logger.error('Failed to connect to database', error);
      throw error;
    }
  }

  /**
   * Gracefully disconnect from database on module shutdown
   */
  async onModuleDestroy() {
    try {
      await disconnectPrisma();
      this.logger.log('Database disconnected successfully');
    } catch (error) {
      this.logger.error('Error disconnecting from database', error);
    }
  }

  /**
   * Health check for database connection
   */
  async healthCheck(): Promise<boolean> {
    return checkDatabaseConnection();
  }

  /**
   * Clean database (useful for testing)
   * WARNING: This will delete all data
   */
  async cleanDatabase() {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Cannot clean database in production');
    }

    const models = Reflect.ownKeys(prisma).filter(
      (key) => typeof key === 'string' && key[0] !== '_' && key[0] !== '$'
    );

    return Promise.all(
      models.map((modelKey) => {
        const model = prisma[modelKey as keyof typeof prisma];
        if (model && typeof model === 'object' && 'deleteMany' in model) {
          return (model as any).deleteMany();
        }
      })
    );
  }

  /**
   * Proxy all Prisma client methods through this service
   * This allows services to use PrismaService as a drop-in replacement
   */
  get user() { return prisma.user; }
  get refreshToken() { return prisma.refreshToken; }
  get activityLog() { return prisma.activityLog; }
  get vendor() { return prisma.vendor; }
  get vendorBankAccount() { return prisma.vendorBankAccount; }
  get vendorDocument() { return prisma.vendorDocument; }
  get category() { return prisma.category; }
  get product() { return prisma.product; }
  get productImage() { return prisma.productImage; }
  get productVariant() { return prisma.productVariant; }
  get inventory() { return prisma.inventory; }
  get address() { return prisma.address; }
  get cart() { return prisma.cart; }
  get cartItem() { return prisma.cartItem; }
  get order() { return prisma.order; }
  get orderItem() { return prisma.orderItem; }
  get orderStatusHistory() { return prisma.orderStatusHistory; }
  get payment() { return prisma.payment; }
  get refund() { return prisma.refund; }
  get payout() { return prisma.payout; }
  get shipping() { return prisma.shipping; }
  get shippingZone() { return prisma.shippingZone; }
  get shippingRate() { return prisma.shippingRate; }
  get review() { return prisma.review; }
  get reviewMedia() { return prisma.reviewMedia; }
  get wishlist() { return prisma.wishlist; }
  get coupon() { return prisma.coupon; }
  get couponUsage() { return prisma.couponUsage; }
  get notification() { return prisma.notification; }
  get newsletter() { return prisma.newsletter; }
  get page() { return prisma.page; }
  get media() { return prisma.media; }
  get setting() { return prisma.setting; }
  get auditLog() { return prisma.auditLog; }

  /**
   * Expose Prisma transaction method
   */
  get $transaction() { return prisma.$transaction.bind(prisma); }
  get $connect() { return prisma.$connect.bind(prisma); }
  get $disconnect() { return prisma.$disconnect.bind(prisma); }
  get $executeRaw() { return prisma.$executeRaw.bind(prisma); }
  get $executeRawUnsafe() { return prisma.$executeRawUnsafe.bind(prisma); }
  get $queryRaw() { return prisma.$queryRaw.bind(prisma); }
  get $queryRawUnsafe() { return prisma.$queryRawUnsafe.bind(prisma); }
}
