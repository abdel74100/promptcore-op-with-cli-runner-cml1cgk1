import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsArray,
  IsDateString,
  IsInt,
  Min,
  Max,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';
import { CouponType } from '@prisma/client';

export class CreateCouponDto {
  @ApiProperty({
    description: 'Unique coupon code (uppercase letters and numbers)',
    example: 'SUMMER2024',
  })
  @IsString()
  @MinLength(4)
  @MaxLength(50)
  @Matches(/^[A-Z0-9_-]+$/, {
    message: 'Code must contain only uppercase letters, numbers, underscores, and hyphens',
  })
  code: string;

  @ApiProperty({
    description: 'Type of discount',
    enum: CouponType,
    example: 'PERCENTAGE',
  })
  @IsEnum(CouponType)
  type: CouponType;

  @ApiProperty({
    description: 'Discount value (percentage 0-100 or fixed amount)',
    example: 20,
  })
  @IsNumber()
  @Min(0)
  value: number;

  @ApiPropertyOptional({
    description: 'Maximum total uses allowed',
    example: 100,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  maxUses?: number;

  @ApiPropertyOptional({
    description: 'Maximum uses per user',
    example: 1,
    default: 1,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  maxUsesPerUser?: number;

  @ApiPropertyOptional({
    description: 'Minimum purchase amount required',
    example: 50,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  minPurchaseAmount?: number;

  @ApiPropertyOptional({
    description: 'Maximum discount amount (for percentage coupons)',
    example: 100,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  maxDiscountAmount?: number;

  @ApiPropertyOptional({
    description: 'Category IDs this coupon applies to (empty = all)',
    type: [String],
    example: ['cat_123', 'cat_456'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  applicableCategories?: string[];

  @ApiPropertyOptional({
    description: 'Product IDs this coupon applies to (empty = all)',
    type: [String],
    example: ['prod_123', 'prod_456'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  applicableProducts?: string[];

  @ApiPropertyOptional({
    description: 'Vendor IDs this coupon applies to (empty = all)',
    type: [String],
    example: ['vendor_123', 'vendor_456'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  applicableVendors?: string[];

  @ApiProperty({
    description: 'Start date for coupon validity',
    example: '2024-01-01T00:00:00Z',
  })
  @IsDateString()
  validFrom: string;

  @ApiPropertyOptional({
    description: 'End date for coupon validity (null = no expiry)',
    example: '2024-12-31T23:59:59Z',
  })
  @IsOptional()
  @IsDateString()
  validUntil?: string;

  @ApiPropertyOptional({
    description: 'Public description of the coupon',
    example: 'Get 20% off on all summer collections',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({
    description: 'Internal notes (admin only)',
    example: 'Campaign for summer promotion 2024',
  })
  @IsOptional()
  @IsString()
  internalNotes?: string;
}
