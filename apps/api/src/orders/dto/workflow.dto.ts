import { IsEnum, IsOptional, IsString, IsBoolean, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus } from '@prisma/client';

export class TransitionOrderStatusDto {
  @ApiProperty({
    enum: OrderStatus,
    description: 'Target order status',
  })
  @IsEnum(OrderStatus)
  status: OrderStatus;

  @ApiPropertyOptional({
    description: 'Notes about the transition',
  })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiPropertyOptional({
    description: 'Additional metadata for the transition',
  })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Whether to notify the customer',
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  notifyCustomer?: boolean;
}

export class BulkTransitionDto {
  @ApiProperty({
    description: 'Order IDs to transition',
    type: [String],
  })
  orderIds: string[];

  @ApiProperty({
    enum: OrderStatus,
    description: 'Target order status',
  })
  @IsEnum(OrderStatus)
  status: OrderStatus;

  @ApiPropertyOptional({
    description: 'Notes about the transition',
  })
  @IsString()
  @IsOptional()
  notes?: string;
}

export class OrderWorkflowInfoDto {
  @ApiProperty({
    description: 'Current order status',
    enum: OrderStatus,
  })
  currentStatus: OrderStatus;

  @ApiProperty({
    description: 'Available next statuses',
    enum: OrderStatus,
    isArray: true,
  })
  availableTransitions: OrderStatus[];

  @ApiProperty({
    description: 'Whether the order can be cancelled',
  })
  canCancel: boolean;

  @ApiProperty({
    description: 'Whether the order can be refunded',
  })
  canRefund: boolean;

  @ApiProperty({
    description: 'Whether the order can be modified',
  })
  canModify: boolean;

  @ApiProperty({
    description: 'Status history',
    type: 'array',
  })
  statusHistory: Array<{
    status: OrderStatus;
    notes: string | null;
    createdAt: Date;
    createdBy: string | null;
  }>;
}

export class OrderStatusHistoryDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  orderId: string;

  @ApiProperty({ enum: OrderStatus })
  status: OrderStatus;

  @ApiProperty({ required: false })
  notes?: string;

  @ApiProperty({ required: false })
  createdBy?: string;

  @ApiProperty()
  createdAt: Date;
}

export class WorkflowValidationResultDto {
  @ApiProperty()
  isValid: boolean;

  @ApiProperty({ required: false })
  error?: string;

  @ApiProperty({ type: [String] })
  availableTransitions: OrderStatus[];
}
