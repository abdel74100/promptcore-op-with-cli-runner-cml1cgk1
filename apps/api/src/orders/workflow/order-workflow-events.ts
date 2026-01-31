import { Injectable, Logger } from '@nestjs/common';
import { OrderStatus, UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

export interface OrderStatusChangeEvent {
  orderId: string;
  orderNumber: string;
  fromStatus: OrderStatus;
  toStatus: OrderStatus;
  userId: string;
  userRole: UserRole;
  notes?: string;
  metadata?: Record<string, any>;
  timestamp: Date;
}

@Injectable()
export class OrderWorkflowEvents {
  private readonly logger = new Logger(OrderWorkflowEvents.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Handle order status change event
   */
  async handleStatusChange(event: OrderStatusChangeEvent): Promise<void> {
    this.logger.log(
      `Order ${event.orderNumber} status changed: ${event.fromStatus} -> ${event.toStatus}`,
    );

    try {
      await Promise.all([
        this.createNotifications(event),
        this.logActivity(event),
        this.triggerWebhooks(event),
        this.sendEmails(event),
        this.updateAnalytics(event),
      ]);
    } catch (error) {
      this.logger.error(`Error handling status change event: ${error.message}`);
    }
  }

  /**
   * Create notifications for relevant parties
   */
  private async createNotifications(
    event: OrderStatusChangeEvent,
  ): Promise<void> {
    const order = await this.prisma.order.findUnique({
      where: { id: event.orderId },
      include: {
        user: true,
        items: {
          include: {
            vendor: {
              include: {
                user: true,
              },
            },
          },
        },
      },
    });

    if (!order) return;

    const notifications: Array<{
      userId: string;
      type: string;
      title: string;
      message: string;
      metadata: any;
    }> = [];

    // Notify customer
    notifications.push({
      userId: order.userId,
      type: 'ORDER_STATUS_UPDATE',
      title: this.getCustomerNotificationTitle(event.toStatus),
      message: this.getCustomerNotificationMessage(
        order.orderNumber,
        event.toStatus,
      ),
      metadata: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        status: event.toStatus,
      },
    });

    // Notify vendors for their items
    const vendorIds = new Set(order.items.map((item) => item.vendor.userId));
    for (const vendorUserId of vendorIds) {
      notifications.push({
        userId: vendorUserId,
        type: 'ORDER_STATUS_UPDATE',
        title: this.getVendorNotificationTitle(event.toStatus),
        message: this.getVendorNotificationMessage(
          order.orderNumber,
          event.toStatus,
        ),
        metadata: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          status: event.toStatus,
        },
      });
    }

    // Create all notifications
    await this.prisma.notification.createMany({
      data: notifications,
    });
  }

  /**
   * Log activity for audit trail
   */
  private async logActivity(event: OrderStatusChangeEvent): Promise<void> {
    await this.prisma.activityLog.create({
      data: {
        userId: event.userId,
        action: 'ORDER_STATUS_CHANGED',
        description: `Order ${event.orderNumber} status changed from ${event.fromStatus} to ${event.toStatus}`,
        metadata: {
          orderId: event.orderId,
          orderNumber: event.orderNumber,
          fromStatus: event.fromStatus,
          toStatus: event.toStatus,
          userRole: event.userRole,
          notes: event.notes,
          ...event.metadata,
        },
      },
    });
  }

  /**
   * Trigger webhooks for integrations
   */
  private async triggerWebhooks(event: OrderStatusChangeEvent): Promise<void> {
    // Get webhooks configured for this event type
    const webhooks = await this.prisma.$queryRaw<
      Array<{ id: string; url: string; secret: string }>
    >`
      SELECT id, url, secret 
      FROM webhooks 
      WHERE is_active = true 
      AND events @> ARRAY['order.status_changed']::text[]
    `.catch(() => []);

    if (webhooks.length === 0) return;

    const payload = {
      event: 'order.status_changed',
      data: {
        orderId: event.orderId,
        orderNumber: event.orderNumber,
        fromStatus: event.fromStatus,
        toStatus: event.toStatus,
        timestamp: event.timestamp.toISOString(),
      },
    };

    // Trigger webhooks asynchronously (non-blocking)
    webhooks.forEach((webhook) => {
      this.callWebhook(webhook.url, webhook.secret, payload).catch((error) => {
        this.logger.error(
          `Failed to call webhook ${webhook.id}: ${error.message}`,
        );
      });
    });
  }

  /**
   * Call webhook endpoint
   */
  private async callWebhook(
    url: string,
    secret: string,
    payload: any,
  ): Promise<void> {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Secret': secret,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Webhook returned status ${response.status}`);
      }
    } catch (error) {
      throw new Error(`Webhook call failed: ${error.message}`);
    }
  }

  /**
   * Send email notifications
   */
  private async sendEmails(event: OrderStatusChangeEvent): Promise<void> {
    const order = await this.prisma.order.findUnique({
      where: { id: event.orderId },
      include: {
        user: true,
        shippingAddress: true,
        items: {
          include: {
            product: true,
            vendor: {
              include: {
                user: true,
              },
            },
          },
        },
      },
    });

    if (!order) return;

    // Use email service fallback adapter
    const emailData = {
      to: order.user.email,
      subject: this.getEmailSubject(order.orderNumber, event.toStatus),
      template: 'order-status-update',
      context: {
        customerName: `${order.user.firstName} ${order.user.lastName}`,
        orderNumber: order.orderNumber,
        status: event.toStatus,
        statusMessage: this.getStatusMessage(event.toStatus),
        orderUrl: `${process.env.FRONTEND_URL}/orders/${order.id}`,
        trackingNumber: order.trackingNumber,
        estimatedDelivery: order.estimatedDelivery,
      },
    };

    // Save email to fallback location (file-based)
    const emailsDir = process.env.FALLBACK_EMAILS_DIR || './.fallback/emails';
    const fs = await import('fs').then((m) => m.promises);
    const path = await import('path');

    try {
      await fs.mkdir(emailsDir, { recursive: true });
      const filename = `order-${order.orderNumber}-${event.toStatus.toLowerCase()}-${Date.now()}.json`;
      await fs.writeFile(
        path.join(emailsDir, filename),
        JSON.stringify(emailData, null, 2),
      );
      this.logger.log(`Email saved to ${filename}`);
    } catch (error) {
      this.logger.error(`Failed to save email: ${error.message}`);
    }
  }

  /**
   * Update analytics and metrics
   */
  private async updateAnalytics(event: OrderStatusChangeEvent): Promise<void> {
    // Track order status transitions for analytics
    const metricsKey = `order_status_transitions:${event.toStatus}`;
    const date = new Date().toISOString().split('T')[0];

    // This would typically update a time-series database or analytics service
    // For now, we'll log it for tracking
    this.logger.debug(`Analytics: ${metricsKey} on ${date}`);

    // Update vendor metrics if order is completed
    if (event.toStatus === OrderStatus.COMPLETED) {
      const order = await this.prisma.order.findUnique({
        where: { id: event.orderId },
        include: {
          items: true,
        },
      });

      if (order) {
        // Group items by vendor
        const vendorTotals = new Map<string, number>();
        for (const item of order.items) {
          const current = vendorTotals.get(item.vendorId) || 0;
          vendorTotals.set(item.vendorId, current + item.vendorPayout);
        }

        // Update vendor stats
        for (const [vendorId, revenue] of vendorTotals) {
          await this.prisma.vendor.update({
            where: { id: vendorId },
            data: {
              totalSales: { increment: 1 },
              totalRevenue: { increment: revenue },
            },
          });
        }
      }
    }
  }

  /**
   * Get customer notification title based on status
   */
  private getCustomerNotificationTitle(status: OrderStatus): string {
    const titles: Record<OrderStatus, string> = {
      [OrderStatus.PENDING]: 'Order Received',
      [OrderStatus.PROCESSING]: 'Order Processing',
      [OrderStatus.CONFIRMED]: 'Order Confirmed',
      [OrderStatus.SHIPPED]: 'Order Shipped',
      [OrderStatus.IN_TRANSIT]: 'Order In Transit',
      [OrderStatus.DELIVERED]: 'Order Delivered',
      [OrderStatus.COMPLETED]: 'Order Completed',
      [OrderStatus.CANCELLED]: 'Order Cancelled',
      [OrderStatus.REFUNDED]: 'Order Refunded',
      [OrderStatus.FAILED]: 'Order Failed',
    };
    return titles[status] || 'Order Update';
  }

  /**
   * Get customer notification message
   */
  private getCustomerNotificationMessage(
    orderNumber: string,
    status: OrderStatus,
  ): string {
    const messages: Record<OrderStatus, string> = {
      [OrderStatus.PENDING]: `Your order ${orderNumber} has been received and is awaiting payment.`,
      [OrderStatus.PROCESSING]: `Your order ${orderNumber} is being prepared.`,
      [OrderStatus.CONFIRMED]: `Your order ${orderNumber} has been confirmed and will be shipped soon.`,
      [OrderStatus.SHIPPED]: `Your order ${orderNumber} has been shipped.`,
      [OrderStatus.IN_TRANSIT]: `Your order ${orderNumber} is on its way to you.`,
      [OrderStatus.DELIVERED]: `Your order ${orderNumber} has been delivered.`,
      [OrderStatus.COMPLETED]: `Your order ${orderNumber} is complete. Thank you for your purchase!`,
      [OrderStatus.CANCELLED]: `Your order ${orderNumber} has been cancelled.`,
      [OrderStatus.REFUNDED]: `Your order ${orderNumber} has been refunded.`,
      [OrderStatus.FAILED]: `Your order ${orderNumber} has failed. Please contact support.`,
    };
    return messages[status] || `Your order ${orderNumber} status has been updated.`;
  }

  /**
   * Get vendor notification title
   */
  private getVendorNotificationTitle(status: OrderStatus): string {
    const titles: Record<OrderStatus, string> = {
      [OrderStatus.PENDING]: 'New Order Pending',
      [OrderStatus.PROCESSING]: 'Order Being Processed',
      [OrderStatus.CONFIRMED]: 'Order Confirmed',
      [OrderStatus.SHIPPED]: 'Order Shipped',
      [OrderStatus.IN_TRANSIT]: 'Order In Transit',
      [OrderStatus.DELIVERED]: 'Order Delivered',
      [OrderStatus.COMPLETED]: 'Order Completed',
      [OrderStatus.CANCELLED]: 'Order Cancelled',
      [OrderStatus.REFUNDED]: 'Order Refunded',
      [OrderStatus.FAILED]: 'Order Failed',
    };
    return titles[status] || 'Order Update';
  }

  /**
   * Get vendor notification message
   */
  private getVendorNotificationMessage(
    orderNumber: string,
    status: OrderStatus,
  ): string {
    const messages: Record<OrderStatus, string> = {
      [OrderStatus.PENDING]: `New order ${orderNumber} received, awaiting payment.`,
      [OrderStatus.PROCESSING]: `Order ${orderNumber} payment confirmed. Please prepare for shipment.`,
      [OrderStatus.CONFIRMED]: `Order ${orderNumber} confirmed. Ready to ship.`,
      [OrderStatus.SHIPPED]: `Order ${orderNumber} has been marked as shipped.`,
      [OrderStatus.IN_TRANSIT]: `Order ${orderNumber} is in transit.`,
      [OrderStatus.DELIVERED]: `Order ${orderNumber} has been delivered.`,
      [OrderStatus.COMPLETED]: `Order ${orderNumber} is complete.`,
      [OrderStatus.CANCELLED]: `Order ${orderNumber} was cancelled.`,
      [OrderStatus.REFUNDED]: `Order ${orderNumber} was refunded.`,
      [OrderStatus.FAILED]: `Order ${orderNumber} has failed.`,
    };
    return messages[status] || `Order ${orderNumber} status updated.`;
  }

  /**
   * Get email subject
   */
  private getEmailSubject(orderNumber: string, status: OrderStatus): string {
    return `Order ${orderNumber} - ${this.getStatusMessage(status)}`;
  }

  /**
   * Get human-readable status message
   */
  private getStatusMessage(status: OrderStatus): string {
    const messages: Record<OrderStatus, string> = {
      [OrderStatus.PENDING]: 'Pending Payment',
      [OrderStatus.PROCESSING]: 'Processing',
      [OrderStatus.CONFIRMED]: 'Confirmed',
      [OrderStatus.SHIPPED]: 'Shipped',
      [OrderStatus.IN_TRANSIT]: 'In Transit',
      [OrderStatus.DELIVERED]: 'Delivered',
      [OrderStatus.COMPLETED]: 'Completed',
      [OrderStatus.CANCELLED]: 'Cancelled',
      [OrderStatus.REFUNDED]: 'Refunded',
      [OrderStatus.FAILED]: 'Failed',
    };
    return messages[status] || status;
  }
}
