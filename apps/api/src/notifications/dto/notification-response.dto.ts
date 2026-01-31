import { ApiProperty } from '@nestjs/swagger';
import { NotificationType, NotificationChannel } from '@prisma/client';

export class NotificationResponseDto {
  @ApiProperty({
    description: 'Notification ID',
    example: 'clxyz123456789',
  })
  id: string;

  @ApiProperty({
    description: 'User ID',
    example: 'clxyz123456789',
  })
  userId: string;

  @ApiProperty({
    description: 'Notification type',
    enum: NotificationType,
    example: NotificationType.ORDER_CONFIRMED,
  })
  type: NotificationType;

  @ApiProperty({
    description: 'Notification channel',
    enum: NotificationChannel,
    example: NotificationChannel.IN_APP,
  })
  channel: NotificationChannel;

  @ApiProperty({
    description: 'Notification title',
    example: 'Order Confirmed',
  })
  title: string;

  @ApiProperty({
    description: 'Notification message',
    example: 'Your order #ORD-123 has been confirmed',
  })
  message: string;

  @ApiProperty({
    description: 'Action URL',
    example: '/orders/clxyz123456789',
    nullable: true,
  })
  actionUrl: string | null;

  @ApiProperty({
    description: 'Is notification read',
    example: false,
  })
  isRead: boolean;

  @ApiProperty({
    description: 'Read timestamp',
    example: '2024-01-30T10:00:00Z',
    nullable: true,
  })
  readAt: Date | null;

  @ApiProperty({
    description: 'Is notification sent',
    example: true,
  })
  isSent: boolean;

  @ApiProperty({
    description: 'Sent timestamp',
    example: '2024-01-30T10:00:00Z',
    nullable: true,
  })
  sentAt: Date | null;

  @ApiProperty({
    description: 'Additional metadata',
    example: { orderId: 'clxyz123456789', amount: 100 },
    nullable: true,
  })
  metadata: any;

  @ApiProperty({
    description: 'Creation timestamp',
    example: '2024-01-30T10:00:00Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Last update timestamp',
    example: '2024-01-30T10:00:00Z',
  })
  updatedAt: Date;
}

export class NotificationStatsDto {
  @ApiProperty({
    description: 'Total notifications count',
    example: 50,
  })
  total: number;

  @ApiProperty({
    description: 'Unread notifications count',
    example: 10,
  })
  unread: number;

  @ApiProperty({
    description: 'Read notifications count',
    example: 40,
  })
  read: number;

  @ApiProperty({
    description: 'Counts by type',
    example: {
      ORDER_CONFIRMED: 5,
      ORDER_SHIPPED: 3,
      ORDER_DELIVERED: 2,
    },
  })
  byType: Record<string, number>;
}
