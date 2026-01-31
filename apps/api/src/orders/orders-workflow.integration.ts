import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OrderStatus, UserRole } from '@prisma/client';
import { OrderStatusWorkflowService } from './workflow/order-status-workflow.service';
import { UpdateOrderStatusDto } from './dto';
import { TransitionOrderStatusDto } from './dto/workflow.dto';

/**
 * Integration layer between OrdersService and Workflow
 * This service handles order status transitions with workflow validation
 */
@Injectable()
export class OrdersWorkflowIntegration {
  private readonly logger = new Logger(OrdersWorkflowIntegration.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly workflowService: OrderStatusWorkflowService,
  ) {}

  /**
   * Transition order status with workflow validation
   */
  async transitionOrderStatus(
    orderId: string,
    userId: string,
    userRole: UserRole,
    transitionDto: TransitionOrderStatusDto,
  ) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            vendor: true,
          },
        },
        user: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Permission check
    if (userRole === UserRole.CUSTOMER && order.userId !== userId) {
      throw new ForbiddenException('You can only modify your own orders');
    }

    if (userRole === UserRole.VENDOR) {
      const vendorHasItems = order.items.some(
        (item) => item.vendor.userId === userId,
      );
      if (!vendorHasItems) {
        throw new ForbiddenException('You can only modify orders containing your products');
      }
    }

    // Execute workflow transition
    const result = await this.workflowService.transitionStatus(
      orderId,
      transitionDto.targetStatus,
      {
        userId,
        userRole,
        notes: transitionDto.notes,
        metadata: transitionDto.metadata,
        notifyCustomer: transitionDto.notifyCustomer,
        notifyVendor: transitionDto.notifyVendor,
        trackingNumber: transitionDto.trackingNumber,
        carrier: transitionDto.carrier,
        estimatedDelivery: transitionDto.estimatedDelivery,
      },
    );

    this.logger.log(
      `Order ${order.orderNumber} transitioned from ${result.fromStatus} to ${result.toStatus} by user ${userId}`,
    );

    return result;
  }

  /**
   * Legacy updateStatus method wrapper for backward compatibility
   */
  async updateStatus(
    orderId: string,
    userId: string,
    userRole: UserRole,
    updateStatusDto: UpdateOrderStatusDto,
  ) {
    return this.transitionOrderStatus(orderId, userId, userRole, {
      targetStatus: updateStatusDto.status,
      notes: updateStatusDto.notes,
      notifyCustomer: true,
      notifyVendor: true,
    });
  }

  /**
   * Get order status history with transition details
   */
  async getOrderStatusHistory(orderId: string) {
    const history = await this.prisma.orderStatusHistory.findMany({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
    });

    return history.map((entry) => ({
      id: entry.id,
      status: entry.status,
      notes: entry.notes,
      metadata: entry.metadata,
      createdBy: entry.createdBy,
      createdAt: entry.createdAt,
    }));
  }

  /**
   * Get available transitions for an order
   */
  async getAvailableTransitions(orderId: string, userId: string, userRole: UserRole) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return this.workflowService.getAvailableTransitions(order.status, userRole);
  }

  /**
   * Validate if a status transition is allowed
   */
  async validateTransition(
    orderId: string,
    targetStatus: OrderStatus,
    userId: string,
    userRole: UserRole,
  ): Promise<{ isValid: boolean; reason?: string }> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      return { isValid: false, reason: 'Order not found' };
    }

    return this.workflowService.validateTransition(
      order.status,
      targetStatus,
      userRole,
    );
  }

  /**
   * Automatically transition order based on payment status
   */
  async handlePaymentStatusChange(orderId: string, paymentStatus: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    let targetStatus: OrderStatus | null = null;

    switch (paymentStatus) {
      case 'PAID':
        if (order.status === OrderStatus.PENDING) {
          targetStatus = OrderStatus.PROCESSING;
        }
        break;
      case 'FAILED':
        if (order.status === OrderStatus.PENDING) {
          targetStatus = OrderStatus.FAILED;
        }
        break;
      case 'REFUNDED':
        if ([OrderStatus.PROCESSING, OrderStatus.CONFIRMED, OrderStatus.SHIPPED].includes(order.status)) {
          targetStatus = OrderStatus.REFUNDED;
        }
        break;
    }

    if (targetStatus) {
      return this.workflowService.transitionStatus(orderId, targetStatus, {
        userId: 'system',
        userRole: UserRole.ADMIN,
        notes: `Automatic transition due to payment status change: ${paymentStatus}`,
        metadata: { paymentStatus, automated: true },
      });
    }

    return null;
  }

  /**
   * Automatically complete delivered orders after a certain time
   */
  async autoCompleteDeliveredOrders(daysAfterDelivery: number = 7) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysAfterDelivery);

    const ordersToComplete = await this.prisma.order.findMany({
      where: {
        status: OrderStatus.DELIVERED,
        deliveredAt: {
          lte: cutoffDate,
        },
      },
    });

    const results = [];
    for (const order of ordersToComplete) {
      try {
        const result = await this.workflowService.transitionStatus(
          order.id,
          OrderStatus.COMPLETED,
          {
            userId: 'system',
            userRole: UserRole.ADMIN,
            notes: `Automatically completed ${daysAfterDelivery} days after delivery`,
            metadata: { automated: true, daysAfterDelivery },
          },
        );
        results.push(result);
      } catch (error) {
        this.logger.error(
          `Failed to auto-complete order ${order.orderNumber}: ${error.message}`,
        );
      }
    }

    return results;
  }

  /**
   * Cancel pending orders that haven't been paid within a certain time
   */
  async cancelUnpaidOrders(hoursWithoutPayment: number = 24) {
    const cutoffDate = new Date();
    cutoffDate.setHours(cutoffDate.getHours() - hoursWithoutPayment);

    const ordersToCancel = await this.prisma.order.findMany({
      where: {
        status: OrderStatus.PENDING,
        paymentStatus: 'PENDING',
        createdAt: {
          lte: cutoffDate,
        },
      },
    });

    const results = [];
    for (const order of ordersToCancel) {
      try {
        const result = await this.workflowService.transitionStatus(
          order.id,
          OrderStatus.CANCELLED,
          {
            userId: 'system',
            userRole: UserRole.ADMIN,
            notes: `Automatically cancelled after ${hoursWithoutPayment} hours without payment`,
            metadata: { automated: true, hoursWithoutPayment },
          },
        );
        results.push(result);
      } catch (error) {
        this.logger.error(
          `Failed to auto-cancel order ${order.orderNumber}: ${error.message}`,
        );
      }
    }

    return results;
  }
}
