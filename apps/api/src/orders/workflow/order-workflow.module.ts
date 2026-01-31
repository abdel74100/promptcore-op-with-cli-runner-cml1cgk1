import { Module } from '@nestjs/common';
import { OrderStatusWorkflowService } from './order-status-workflow.service';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [OrderStatusWorkflowService],
  exports: [OrderStatusWorkflowService],
})
export class OrderWorkflowModule {}
