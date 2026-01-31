import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsNotEmpty, IsBoolean } from 'class-validator';

export class InitiateCheckoutDto {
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
  @IsBoolean()
  @IsOptional()
  savePaymentMethod?: boolean;
}
