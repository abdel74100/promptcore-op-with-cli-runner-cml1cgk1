import { IsString, IsOptional, IsEnum, IsNotEmpty } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentMethod } from '@prisma/client';

export class CreateOrderDto {
  @ApiProperty({
    description: 'Shipping address ID',
    example: 'clxxx123456789',
  })
  @IsString()
  @IsNotEmpty()
  shippingAddressId: string;

  @ApiPropertyOptional({
    description: 'Billing address ID (if different from shipping)',
    example: 'clxxx987654321',
  })
  @IsString()
  @IsOptional()
  billingAddressId?: string;

  @ApiProperty({
    description: 'Payment method',
    enum: PaymentMethod,
    example: PaymentMethod.STRIPE,
  })
  @IsEnum(PaymentMethod)
  @IsNotEmpty()
  paymentMethod: PaymentMethod;

  @ApiPropertyOptional({
    description: 'Customer notes or special instructions',
    example: 'Please ring doorbell twice',
  })
  @IsString()
  @IsOptional()
  customerNotes?: string;
}
