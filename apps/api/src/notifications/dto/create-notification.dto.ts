import { IsString, IsEnum, IsOptional, IsObject, IsUrl, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { NotificationType, NotificationChannel } from '@prisma/client';

export class CreateNotificationDto {
  @ApiProperty({
    description: 'User ID to send notification to',
    example: 'clx1234567890',
  })
  @IsString()
  userId: string;

  @ApiProperty({
    enum: NotificationType,
    description: 'Type of notification',
    example: NotificationType.ORDER_CONFIRMED,
  })
  @IsEnum(NotificationType)
  type: NotificationType;

  @ApiPropertyOptional({
    enum: NotificationChannel,
    description: 'Notification channel (defaults to IN_APP)',
    example: NotificationChannel.IN_APP,
    default: NotificationChannel.IN_APP,
  })
  @IsEnum(NotificationChannel)
  @IsOptional()
  channel?: NotificationChannel;

  @ApiProperty({
    description: 'Notification title',
    example: 'Order Confirmed',
    maxLength: 255,
  })
  @IsString()
  @MaxLength(255)
  title: string;

  @ApiProperty({
    description: 'Notification message',
    example: 'Your order #12345 has been confirmed and is being processed.',
  })
  @IsString()
  message: string;

  @ApiPropertyOptional({
    description: 'Action URL for the notification',
    example: '/orders/clx1234567890',
  })
  @IsString()
  @IsOptional()
  actionUrl?: string;

  @ApiPropertyOptional({
    description: 'Additional metadata',
    example: { orderId: 'clx1234567890', amount: 99.99 },
  })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}
