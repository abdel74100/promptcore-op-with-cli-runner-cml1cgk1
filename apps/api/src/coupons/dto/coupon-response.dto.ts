import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CouponType, CouponStatus } from '@prisma/client';

export class CouponResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  code: string;

  @ApiProperty({ enum: CouponType })
  type: CouponType;

  @ApiProperty()
  value: number;

  @ApiProperty({ enum: CouponStatus })
  status: CouponStatus;

  @ApiPropertyOptional()
  maxUses?: number;

  @ApiProperty()
  maxUsesPerUser: number;

  @ApiProperty()
  currentUses: number;

  @ApiPropertyOptional()
  minPurchaseAmount?: number;

  @ApiPropertyOptional()
  maxDiscountAmount?: number;

  @ApiProperty({ type: [String] })
  applicableCategories: string[];

  @ApiProperty({ type: [String] })
  applicableProducts: string[];

  @ApiProperty({ type: [String] })
  applicableVendors: string[];

  @ApiProperty()
  validFrom: Date;

  @ApiPropertyOptional()
  validUntil?: Date;

  @ApiPropertyOptional()
  description?: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class CouponValidationResultDto {
  @ApiProperty()
  valid: boolean;

  @ApiPropertyOptional()
  couponId?: string;

  @ApiPropertyOptional()
  code?: string;

  @ApiPropertyOptional({ enum: CouponType })
  type?: CouponType;

  @ApiPropertyOptional()
  value?: number;

  @ApiPropertyOptional()
  discountAmount?: number;

  @ApiPropertyOptional()
  message?: string;

  @ApiProperty({ type: [String] })
  errors: string[];
}

export class ApplyCouponResponseDto {
  @ApiProperty()
  success: boolean;

  @ApiPropertyOptional()
  couponId?: string;

  @ApiPropertyOptional()
  code?: string;

  @ApiPropertyOptional()
  discountAmount?: number;

  @ApiProperty()
  originalTotal: number;

  @ApiProperty()
  newTotal: number;

  @ApiPropertyOptional()
  message?: string;

  @ApiProperty({ type: [String] })
  errors: string[];
}

export class CouponListResponseDto {
  @ApiProperty({ type: [CouponResponseDto] })
  coupons: CouponResponseDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  totalPages: number;
}

export class CouponStatsDto {
  @ApiProperty()
  couponId: string;

  @ApiProperty()
  code: string;

  @ApiProperty()
  totalUses: number;

  @ApiProperty()
  uniqueUsers: number;

  @ApiProperty()
  totalDiscountGiven: number;

  @ApiProperty()
  averageOrderValue: number;

  @ApiProperty()
  conversionRate: number;
}
