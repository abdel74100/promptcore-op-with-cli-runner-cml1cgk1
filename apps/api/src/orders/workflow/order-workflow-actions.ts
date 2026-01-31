import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { OrderStatus, PaymentStatus } from '@prisma/client';

/**
 * Order workflow actions - Side effects that happen during status transitions
 */
@Injectable()
export class OrderWorkflowActions {
  private readonly logger = new Logger(OrderWorkflowActions.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Actions to execute when order is confirmed
   */
  async onOrderConfirmed(orderId: string, userId: string): Promise<void> {
    this.logger.log(`Executing confirmed actions for order ${orderId}`);

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: true,
        items: {
          include: {
            vendor: true,
          },
        },
      },
    });

    if (!order) {
      return;
    }

    await this.prisma.$transaction(async (tx) => {
      // Send notification to customer
      await tx.notification.create({
        data: {
          userId: order.userId,
          title: 'Order Confirmed',
          message: `Your order #${order.orderNumber} has been confirmed and is being prepared.`,
          type: 'ORDER_CONFIRMED',
          metadata: {
            orderId: order.id,
            orderNumber: order.orderNumber,
          },
        },
      });

      // Notify vendors
      const vendorIds = [...new Set(order.items.map((item) => item.vendorId))];
      for (const vendorId of vendorIds) {
        const vendor = order.items.find((item) => item.vendorId === vendorId)
          ?.vendor;
        if (vendor) {
          await tx.notification.create({
            data: {
              userId: vendor.userId,
              title: 'New Order to Prepare',
              message: `Order #${order.orderNumber} has been confirmed. Please prepare the items for shipment.`,
              type: 'VENDOR_ORDER_CONFIRMED',
              metadata: {
                orderId: order.id,
                orderNumber: order.orderNumber,
              },
            },
          });
        }
      }

      // Log activity
      await tx.activityLog.create({
        data: {
          userId,
          action: 'ORDER_CONFIRMED',
          description: `Order ${order.orderNumber} confirmed`,
          metadata: {
            orderId: order.id,
            orderNumber: order.orderNumber,
          },
        },
      });
    });
  }

  /**
   * Actions to execute when order is shipped
   */
  async onOrderShipped(
    orderId: string,
    userId: string,
    trackingNumber?: string,
    carrier?: string,
  ): Promise<void> {
    this.logger.log(`Executing shipped actions for order ${orderId}`);

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: true,
      },
    });

    if (!order) {
      return;
    }

    await this.prisma.$transaction(async (tx) => {
      // Update tracking information
      if (trackingNumber || carrier) {
        await tx.order.update({
          where: { id: orderId },
          data: {
            trackingNumber: trackingNumber || order.trackingNumber,
            carrier: carrier || order.carrier,
          },
        });
      }

      // Send notification to customer
      const message = trackingNumber
        ? `Your order #${order.orderNumber} has been shipped! Tracking number: ${trackingNumber}`
        : `Your order #${order.orderNumber} has been shipped!`;

      await tx.notification.create({
        data: {
          userId: order.userId,
          title: 'Order Shipped',
          message,
          type: 'ORDER_SHIPPED',
          metadata: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            trackingNumber: trackingNumber || null,
            carrier: carrier || null,
          },
        },
      });

      // Log activity
      await tx.activityLog.create({
        data: {
          userId,
          action: 'ORDER_SHIPPED',
          description: `Order ${order.orderNumber} shipped`,
          metadata: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            trackingNumber: trackingNumber || null,
            carrier: carrier || null,
          },
        },
      });
    });
  }

  /**
   * Actions to execute when order is delivered
   */
  async onOrderDelivered(orderId: string, userId: string): Promise<void> {
    this.logger.log(`Executing delivered actions for order ${orderId}`);

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: true,
        items: {
          include: {
            vendor: true,
          },
        },
      },
    });

    if (!order) {
      return;
    }

    await this.prisma.$transaction(async (tx) => {
      // Send notification to customer
      await tx.notification.create({
        data: {
          userId: order.userId,
          title: 'Order Delivered',
          message: `Your order #${order.orderNumber} has been delivered. Please confirm receipt.`,
          type: 'ORDER_DELIVERED',
          metadata: {
            orderId: order.id,
            orderNumber: order.orderNumber,
          },
        },
      });

      // Notify vendors
      const vendorIds = [...new Set(order.items.map((item) => item.vendorId))];
      for (const vendorId of vendorIds) {
        const vendor = order.items.find((item) => item.vendorId === vendorId)
          ?.vendor;
        if (vendor) {
          await tx.notification.create({
            data: {
              userId: vendor.userId,
              title: 'Order Delivered',
              message: `Order #${order.orderNumber} has been delivered to the customer.`,
              type: 'VENDOR_ORDER_DELIVERED',
              metadata: {
                orderId: order.id,
                orderNumber: order.orderNumber,
              },
            },
          });
        }
      }

      // Auto-complete order after 7 days if not confirmed by customer
      const autoCompleteDate = new Date();
      autoCompleteDate.setDate(autoCompleteDate.getDate() + 7);

      // Log activity
      await tx.activityLog.create({
        data: {
          userId,
          action: 'ORDER_DELIVERED',
          description: `Order ${order.orderNumber} delivered`,
          metadata: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            autoCompleteAt: autoCompleteDate,
          },
        },
      });
    });
  }

  /**
   * Actions to execute when order is completed
   */
  async onOrderCompleted(orderId: string, userId: string): Promise<void> {
    this.logger.log(`Executing completed actions for order ${orderId}`);

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: true,
        items: {
          include: {
            vendor: true,
            product: true,
          },
        },
      },
    });

    if (!order) {
      return;
    }

    await this.prisma.$transaction(async (tx) => {
      // Update vendor statistics
      const vendorStats = new Map<string, { items: number; revenue: number }>();

      for (const item of order.items) {
        const current = vendorStats.get(item.vendorId) || {
          items: 0,
          revenue: 0,
        };
        vendorStats.set(item.vendorId, {
          items: current.items + item.quantity,
          revenue: current.revenue + item.vendorPayout,
        });
      }

      // Update each vendor's stats
      for (const [vendorId, stats] of vendorStats) {
        await tx.vendor.update({
          where: { id: vendorId },
          data: {
            totalSales: { increment: stats.items },
            totalRevenue: { increment: stats.revenue },
          },
        });
      }

      // Update product sales count
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            salesCount: { increment: item.quantity },
          },
        });
      }

      // Send notification to customer asking for review
      await tx.notification.create({
        data: {
          userId: order.userId,
          title: 'Order Completed',
          message: `Your order #${order.orderNumber} is complete. We'd love to hear your feedback!`,
          type: 'ORDER_COMPLETED',
          metadata: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            requestReview: true,
          },
        },
      });

      // Log activity
      await tx.activityLog.create({
        data: {
          userId,
          action: 'ORDER_COMPLETED',
          description: `Order ${order.orderNumber} completed`,
          metadata: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            totalRevenue: order.total,
          },
        },
      });
    });
  }

  /**
   * Actions to execute when order is cancelled
   */
  async onOrderCancelled(
    orderId: string,
    userId: string,
    reason?: string,
  ): Promise<void> {
    this.logger.log(`Executing cancelled actions for order ${orderId}`);

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: true,
        items: {
          include: {
            vendor: true,
            product: true,
          },
        },
      },
    });

    if (!order) {
      return;
    }

    await this.prisma.$transaction(async (tx) => {
      // Restore product stock
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: { increment: item.quantity },
          },
        });

        if (item.variantId) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: {
              stock: { increment: item.quantity },
            },
          });
        }
      }

      // Send notification to customer
      await tx.notification.create({
        data: {
          userId: order.userId,
          title: 'Order Cancelled',
          message: `Your order #${order.orderNumber} has been cancelled. ${reason ? `Reason: ${reason}` : ''}`,
          type: 'ORDER_CANCELLED',
          metadata: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            reason: reason || null,
          },
        },
      });

      // Notify vendors
      const vendorIds = [...new Set(order.items.map((item) => item.vendorId))];
      for (const vendorId of vendorIds) {
        const vendor = order.items.find((item) => item.vendorId === vendorId)
          ?.vendor;
        if (vendor) {
          await tx.notification.create({
            data: {
              userId: vendor.userId,
              title: 'Order Cancelled',
              message: `Order #${order.orderNumber} has been cancelled.`,
              type: 'VENDOR_ORDER_CANCELLED',
              metadata: {
                orderId: order.id,
                orderNumber: order.orderNumber,
                reason: reason || null,
              },
            },
          });
        }
      }

      // If payment was made, initiate refund process
      if (order.paymentStatus === PaymentStatus.PAID) {
        await tx.notification.create({
          data: {
            userId: order.userId,
            title: 'Refund Processing',
            message: `A refund for order #${order.orderNumber} is being processed.`,
            type: 'REFUND_PROCESSING',
            metadata: {
              orderId: order.id,
              orderNumber: order.orderNumber,
              amount: order.total,
            },
          },
        });
      }

      // Log activity
      await tx.activityLog.create({
        data: {
          userId,
          action: 'ORDER_CANCELLED',
          description: `Order ${order.orderNumber} cancelled${reason ? `: ${reason}` : ''}`,
          metadata: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            reason: reason || null,
            stockRestored: true,
          },
        },
      });
    });
  }

  /**
   * Actions to execute when order is refunded
   */
  async onOrderRefunded(
    orderId: string,
    userId: string,
    refundAmount: number,
    reason?: string,
  ): Promise<void> {
    this.logger.log(`Executing refunded actions for order ${orderId}`);

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: true,
        items: {
          include: {
            vendor: true,
          },
        },
      },
    });

    if (!order) {
      return;
    }

    await this.prisma.$transaction(async (tx) => {
      // Send notification to customer
      await tx.notification.create({
        data: {
          userId: order.userId,
          title: 'Refund Processed',
          message: `Your refund of €${refundAmount.toFixed(2)} for order #${order.orderNumber} has been processed.`,
          type: 'REFUND_COMPLETED',
          metadata: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            refundAmount,
            reason: reason || null,
          },
        },
      });

      // Notify vendors
      const vendorIds = [...new Set(order.items.map((item) => item.vendorId))];
      for (const vendorId of vendorIds) {
        const vendor = order.items.find((item) => item.vendorId === vendorId)
          ?.vendor;
        if (vendor) {
          await tx.notification.create({
            data: {
              userId: vendor.userId,
              title: 'Order Refunded',
              message: `Order #${order.orderNumber} has been refunded.`,
              type: 'VENDOR_ORDER_REFUNDED',
              metadata: {
                orderId: order.id,
                orderNumber: order.orderNumber,
                refundAmount,
              },
            },
          });
        }
      }

      // Log activity
      await tx.activityLog.create({
        data: {
          userId,
          action: 'ORDER_REFUNDED',
          description: `Order ${order.orderNumber} refunded: €${refundAmount.toFixed(2)}`,
          metadata: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            refundAmount,
            reason: reason || null,
          },
        },
      });
    });
  }

  /**
   * Actions to execute when payment fails
   */
  async onPaymentFailed(
    orderId: string,
    userId: string,
    errorMessage?: string,
  ): Promise<void> {
    this.logger.log(`Executing payment failed actions for order ${orderId}`);

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: true,
      },
    });

    if (!order) {
      return;
    }

    await this.prisma.$transaction(async (tx) => {
      // Send notification to customer
      await tx.notification.create({
        data: {
          userId: order.userId,
          title: 'Payment Failed',
          message: `Payment for order #${order.orderNumber} has failed. Please try again or use a different payment method.`,
          type: 'PAYMENT_FAILED',
          metadata: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            error: errorMessage || null,
          },
        },
      });

      // Log activity
      await tx.activityLog.create({
        data: {
          userId,
          action: 'PAYMENT_FAILED',
          description: `Payment failed for order ${order.orderNumber}`,
          metadata: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            error: errorMessage || null,
          },
        },
      });
    });
  }

  /**
   * Auto-complete orders that have been delivered for 7+ days
   */
  async autoCompleteDeliveredOrders(): Promise<number> {
    this.logger.log('Running auto-complete for delivered orders');

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const ordersToComplete = await this.prisma.order.findMany({
      where: {
        status: OrderStatus.DELIVERED,
        deliveredAt: {
          lte: sevenDaysAgo,
        },
      },
      include: {
        items: {
          include: {
            vendor: true,
            product: true,
          },
        },
      },
    });

    let completedCount = 0;

    for (const order of ordersToComplete) {
      try {
        await this.prisma.$transaction(async (tx) => {
          // Update order status
          await tx.order.update({
            where: { id: order.id },
            data: {
              status: OrderStatus.COMPLETED,
            },
          });

          // Create status history
          await tx.orderStatusHistory.create({
            data: {
              orderId: order.id,
              status: OrderStatus.COMPLETED,
              notes: 'Auto-completed after 7 days of delivery',
            },
          });

          // Execute completion actions
          await this.onOrderCompleted(order.id, 'system');
        });

        completedCount++;
        this.logger.log(
          `Auto-completed order ${order.orderNumber} (${order.id})`,
        );
      } catch (error) {
        this.logger.error(
          `Failed to auto-complete order ${order.orderNumber}:`,
          error,
        );
      }
    }

    this.logger.log(`Auto-completed ${completedCount} orders`);
    return completedCount;
  }

  /**
   * Cancel orders with failed payments after 24 hours
   */
  async cancelFailedPaymentOrders(): Promise<number> {
    this.logger.log('Running auto-cancel for failed payment orders');

    const oneDayAgo = new Date();
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);

    const ordersToCancel = await this.prisma.order.findMany({
      where: {
        status: OrderStatus.PENDING,
        paymentStatus: PaymentStatus.FAILED,
        createdAt: {
          lte: oneDayAgo,
        },
      },
    });

    let cancelledCount = 0;

    for (const order of ordersToCancel) {
      try {
        await this.prisma.$transaction(async (tx) => {
          await tx.order.update({
            where: { id: order.id },
            data: {
              status: OrderStatus.FAILED,
              cancelledAt: new Date(),
              cancellationReason: 'Payment failed - auto-cancelled after 24 hours',
            },
          });

          await tx.orderStatusHistory.create({
            data: {
              orderId: order.id,
              status: OrderStatus.FAILED,
              notes: 'Auto-cancelled due to failed payment',
            },
          });

          await this.onOrderCancelled(
            order.id,
            'system',
            'Payment failed - auto-cancelled after 24 hours',
          );
        });

        cancelledCount++;
        this.logger.log(
          `Auto-cancelled order ${order.orderNumber} (${order.id})`,
        );
      } catch (error) {
        this.logger.error(
          `Failed to auto-cancel order ${order.orderNumber}:`,
          error,
        );
      }
    }

    this.logger.log(`Auto-cancelled ${cancelledCount} orders`);
    return cancelledCount;
  }
}
