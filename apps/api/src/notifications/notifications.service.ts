import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  Notification,
  NotificationType,
  NotificationChannel,
  Prisma,
} from '@prisma/client';
import {
  CreateNotificationDto,
  UpdateNotificationDto,
  QueryNotificationsDto,
  NotificationStatsDto,
} from './dto';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a notification
   */
  async create(createNotificationDto: CreateNotificationDto): Promise<Notification> {
    const {
      userId,
      type,
      channel = NotificationChannel.IN_APP,
      title,
      message,
      actionUrl,
      metadata,
    } = createNotificationDto;

    // Verify user exists
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    const notification = await this.prisma.notification.create({
      data: {
        userId,
        type,
        channel,
        title,
        message,
        actionUrl,
        metadata,
        isSent: channel === NotificationChannel.IN_APP, // In-app notifications are instantly "sent"
        sentAt: channel === NotificationChannel.IN_APP ? new Date() : null,
      },
    });

    this.logger.log(
      `Notification created: ${notification.id} for user ${userId} (type: ${type})`
    );

    return notification;
  }

  /**
   * Create multiple notifications (bulk)
   */
  async createBulk(notifications: CreateNotificationDto[]): Promise<number> {
    const data = notifications.map((dto) => ({
      userId: dto.userId,
      type: dto.type,
      channel: dto.channel || NotificationChannel.IN_APP,
      title: dto.title,
      message: dto.message,
      actionUrl: dto.actionUrl,
      metadata: dto.metadata,
      isSent: (dto.channel || NotificationChannel.IN_APP) === NotificationChannel.IN_APP,
      sentAt:
        (dto.channel || NotificationChannel.IN_APP) === NotificationChannel.IN_APP
          ? new Date()
          : null,
    }));

    const result = await this.prisma.notification.createMany({
      data,
      skipDuplicates: true,
    });

    this.logger.log(`Bulk notification creation: ${result.count} notifications created`);

    return result.count;
  }

  /**
   * Find all notifications for a user with filtering and pagination
   */
  async findAll(userId: string, query: QueryNotificationsDto) {
    const {
      page = 1,
      limit = 20,
      type,
      channel,
      isRead,
      isSent,
      sortOrder = 'desc',
    } = query;

    const skip = (page - 1) * limit;

    const where: Prisma.NotificationWhereInput = {
      userId,
    };

    if (type !== undefined) {
      where.type = type;
    }

    if (channel !== undefined) {
      where.channel = channel;
    }

    if (isRead !== undefined) {
      where.isRead = isRead;
    }

    if (isSent !== undefined) {
      where.isSent = isSent;
    }

    const [notifications, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: sortOrder },
      }),
      this.prisma.notification.count({ where }),
    ]);

    return {
      data: notifications,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Find notification by ID
   */
  async findById(id: string, userId?: string): Promise<Notification> {
    const notification = await this.prisma.notification.findUnique({
      where: { id },
    });

    if (!notification) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }

    if (userId && notification.userId !== userId) {
      throw new ForbiddenException('You can only access your own notifications');
    }

    return notification;
  }

  /**
   * Get unread notifications for a user
   */
  async findUnread(userId: string, limit: number = 10) {
    const notifications = await this.prisma.notification.findMany({
      where: {
        userId,
        isRead: false,
      },
      take: limit,
      orderBy: { createdAt: 'desc' },
    });

    return notifications;
  }

  /**
   * Get notification statistics for a user
   */
  async getStats(userId: string): Promise<NotificationStatsDto> {
    const [total, unread, byType] = await Promise.all([
      this.prisma.notification.count({
        where: { userId },
      }),
      this.prisma.notification.count({
        where: { userId, isRead: false },
      }),
      this.prisma.notification.groupBy({
        by: ['type'],
        where: { userId },
        _count: {
          type: true,
        },
      }),
    ]);

    const typeStats = byType.reduce(
      (acc, item) => {
        acc[item.type] = item._count.type;
        return acc;
      },
      {} as Record<string, number>
    );

    return {
      total,
      unread,
      read: total - unread,
      byType: typeStats,
    };
  }

  /**
   * Update notification (mark as read/unread)
   */
  async update(
    id: string,
    userId: string,
    updateNotificationDto: UpdateNotificationDto
  ): Promise<Notification> {
    const notification = await this.findById(id, userId);

    const data: Prisma.NotificationUpdateInput = {};

    if (updateNotificationDto.isRead !== undefined) {
      data.isRead = updateNotificationDto.isRead;
      data.readAt = updateNotificationDto.isRead ? new Date() : null;
    }

    const updated = await this.prisma.notification.update({
      where: { id },
      data,
    });

    this.logger.log(
      `Notification updated: ${id} by user ${userId} (isRead: ${updateNotificationDto.isRead})`
    );

    return updated;
  }

  /**
   * Mark notification as read
   */
  async markAsRead(id: string, userId: string): Promise<Notification> {
    return this.update(id, userId, { isRead: true });
  }

  /**
   * Mark notification as unread
   */
  async markAsUnread(id: string, userId: string): Promise<Notification> {
    return this.update(id, userId, { isRead: false });
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId: string): Promise<number> {
    const result = await this.prisma.notification.updateMany({
      where: {
        userId,
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    this.logger.log(`Marked ${result.count} notifications as read for user ${userId}`);

    return result.count;
  }

  /**
   * Delete a notification
   */
  async delete(id: string, userId: string): Promise<void> {
    await this.findById(id, userId);

    await this.prisma.notification.delete({
      where: { id },
    });

    this.logger.log(`Notification deleted: ${id} by user ${userId}`);
  }

  /**
   * Delete all notifications for a user
   */
  async deleteAll(userId: string): Promise<number> {
    const result = await this.prisma.notification.deleteMany({
      where: { userId },
    });

    this.logger.log(`Deleted ${result.count} notifications for user ${userId}`);

    return result.count;
  }

  /**
   * Delete read notifications for a user
   */
  async deleteRead(userId: string): Promise<number> {
    const result = await this.prisma.notification.deleteMany({
      where: {
        userId,
        isRead: true,
      },
    });

    this.logger.log(`Deleted ${result.count} read notifications for user ${userId}`);

    return result.count;
  }

  /**
   * Delete old notifications (older than specified days)
   */
  async deleteOld(days: number = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const result = await this.prisma.notification.deleteMany({
      where: {
        createdAt: {
          lt: cutoffDate,
        },
        isRead: true,
      },
    });

    this.logger.log(
      `Deleted ${result.count} old notifications (older than ${days} days)`
    );

    return result.count;
  }

  /**
   * Send notification for order confirmed
   */
  async notifyOrderConfirmed(userId: string, orderId: string, orderNumber: string) {
    return this.create({
      userId,
      type: NotificationType.ORDER_CONFIRMED,
      channel: NotificationChannel.IN_APP,
      title: 'Order Confirmed',
      message: `Your order #${orderNumber} has been confirmed and is being processed.`,
      actionUrl: `/orders/${orderId}`,
      metadata: { orderId, orderNumber },
    });
  }

  /**
   * Send notification for order shipped
   */
  async notifyOrderShipped(
    userId: string,
    orderId: string,
    orderNumber: string,
    trackingNumber?: string
  ) {
    const message = trackingNumber
      ? `Your order #${orderNumber} has been shipped. Tracking number: ${trackingNumber}`
      : `Your order #${orderNumber} has been shipped.`;

    return this.create({
      userId,
      type: NotificationType.ORDER_SHIPPED,
      channel: NotificationChannel.IN_APP,
      title: 'Order Shipped',
      message,
      actionUrl: `/orders/${orderId}`,
      metadata: { orderId, orderNumber, trackingNumber },
    });
  }

  /**
   * Send notification for order delivered
   */
  async notifyOrderDelivered(userId: string, orderId: string, orderNumber: string) {
    return this.create({
      userId,
      type: NotificationType.ORDER_DELIVERED,
      channel: NotificationChannel.IN_APP,
      title: 'Order Delivered',
      message: `Your order #${orderNumber} has been delivered. Enjoy your purchase!`,
      actionUrl: `/orders/${orderId}`,
      metadata: { orderId, orderNumber },
    });
  }

  /**
   * Send notification for payment received (vendor)
   */
  async notifyPaymentReceived(
    userId: string,
    orderId: string,
    orderNumber: string,
    amount: number
  ) {
    return this.create({
      userId,
      type: NotificationType.PAYMENT_RECEIVED,
      channel: NotificationChannel.IN_APP,
      title: 'Payment Received',
      message: `Payment of €${amount.toFixed(2)} received for order #${orderNumber}.`,
      actionUrl: `/orders/${orderId}`,
      metadata: { orderId, orderNumber, amount },
    });
  }

  /**
   * Send notification for payout processed (vendor)
   */
  async notifyPayoutProcessed(
    userId: string,
    payoutId: string,
    amount: number,
    period: string
  ) {
    return this.create({
      userId,
      type: NotificationType.PAYOUT_PROCESSED,
      channel: NotificationChannel.IN_APP,
      title: 'Payout Processed',
      message: `Your payout of €${amount.toFixed(2)} for ${period} has been processed.`,
      actionUrl: `/vendor/payouts/${payoutId}`,
      metadata: { payoutId, amount, period },
    });
  }

  /**
   * Send notification for product back in stock
   */
  async notifyProductBackInStock(
    userId: string,
    productId: string,
    productName: string
  ) {
    return this.create({
      userId,
      type: NotificationType.PRODUCT_BACK_IN_STOCK,
      channel: NotificationChannel.IN_APP,
      title: 'Product Back in Stock',
      message: `"${productName}" is now back in stock!`,
      actionUrl: `/products/${productId}`,
      metadata: { productId, productName },
    });
  }

  /**
   * Send notification for review posted
   */
  async notifyReviewPosted(
    userId: string,
    reviewId: string,
    productName: string,
    rating: number
  ) {
    return this.create({
      userId,
      type: NotificationType.REVIEW_POSTED,
      channel: NotificationChannel.IN_APP,
      title: 'Review Posted',
      message: `Your ${rating}-star review for "${productName}" has been posted.`,
      actionUrl: `/reviews/${reviewId}`,
      metadata: { reviewId, productName, rating },
    });
  }

  /**
   * Send notification for price drop
   */
  async notifyPriceDrop(
    userId: string,
    productId: string,
    productName: string,
    oldPrice: number,
    newPrice: number
  ) {
    const discount = ((oldPrice - newPrice) / oldPrice * 100).toFixed(0);

    return this.create({
      userId,
      type: NotificationType.PRICE_DROP,
      channel: NotificationChannel.IN_APP,
      title: 'Price Drop Alert',
      message: `"${productName}" is now ${discount}% off! Was €${oldPrice.toFixed(2)}, now €${newPrice.toFixed(2)}.`,
      actionUrl: `/products/${productId}`,
      metadata: { productId, productName, oldPrice, newPrice, discount },
    });
  }

  /**
   * Send notification for private sale starting
   */
  async notifyPrivateSaleStarting(
    userId: string,
    saleId: string,
    saleName: string,
    startTime: Date
  ) {
    return this.create({
      userId,
      type: NotificationType.PRIVATE_SALE_STARTING,
      channel: NotificationChannel.IN_APP,
      title: 'Private Sale Starting Soon',
      message: `"${saleName}" private sale starts soon. Don't miss out on exclusive deals!`,
      actionUrl: `/sales/${saleId}`,
      metadata: { saleId, saleName, startTime },
    });
  }

  /**
   * Send notification for account security
   */
  async notifyAccountSecurity(
    userId: string,
    action: string,
    message: string,
    metadata?: any
  ) {
    return this.create({
      userId,
      type: NotificationType.ACCOUNT_SECURITY,
      channel: NotificationChannel.IN_APP,
      title: 'Security Alert',
      message,
      actionUrl: '/account/security',
      metadata: { action, ...metadata },
    });
  }

  /**
   * Send general notification
   */
  async notifyGeneral(
    userId: string,
    title: string,
    message: string,
    actionUrl?: string,
    metadata?: any
  ) {
    return this.create({
      userId,
      type: NotificationType.GENERAL,
      channel: NotificationChannel.IN_APP,
      title,
      message,
      actionUrl,
      metadata,
    });
  }
}
