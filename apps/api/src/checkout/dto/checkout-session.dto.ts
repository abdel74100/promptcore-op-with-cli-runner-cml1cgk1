import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsEnum, IsNotEmpty, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentMethod } from '@prisma/client';

export class CheckoutSessionDto {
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

  @ApiPropertyOptional({
    description: 'Coupon code to apply',
    example: 'WELCOME10',
  })
  @IsString()
  @IsOptional()
  couponCode?: string;

  @ApiProperty({
    description: 'Payment method',
    enum: PaymentMethod,
    example: PaymentMethod.STRIPE,
    default: PaymentMethod.STRIPE,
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

  @ApiPropertyOptional({
    description: 'Save payment method for future use',
    default: false,
  })
  @IsOptional()
  savePaymentMethod?: boolean;
}

export class VendorShippingOption {
  @ApiProperty()
  vendorId: string;

  @ApiProperty()
  shippingRateId: string;

  @ApiProperty()
  shippingMethod: string;

  @ApiProperty()
  carrier: string;

  @ApiProperty()
  cost: number;

  @ApiProperty()
  estimatedDays: number;
}

export class CheckoutSessionWithShippingDto extends CheckoutSessionDto {
  @ApiProperty({
    description: 'Shipping options for each vendor',
    type: [VendorShippingOption],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VendorShippingOption)
  shippingOptions: VendorShippingOption[];
}
