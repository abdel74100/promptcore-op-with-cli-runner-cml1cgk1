import { IsOptional, IsEnum, IsString, IsDateString } from 'class-validator';
import { OrderStatus, PaymentStatus } from '@prisma/client';
import { Type } from 'class-transformer';

export class OrderQueryDto {
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @IsOptional()
  @IsEnum(PaymentStatus)
  paymentStatus?: PaymentStatus;

  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @IsOptional()
  @IsDateString()
  toDate?: string;

  @IsOptional()
  @IsString()
  orderNumber?: string;

  @IsOptional()
  @Type(() => Number)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  limit?: number = 10;
}

export class VendorOrderQueryDto extends OrderQueryDto {
  @IsOptional()
  @IsString()
  vendorId?: string;
}
