import { Module, Global } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/**
 * Global Prisma Module
 * 
 * This module provides a global PrismaService instance that uses the shared
 * @ecommerce/database package for consistent database access across the application.
 * 
 * The module is marked as @Global(), so PrismaService is available in all modules
 * without needing to import PrismaModule explicitly.
 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
