import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { VendorCartGroupDto } from '../../cart/dto';

export class AddressResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  firstName: string;

  @ApiProperty()
  lastName: string;

  @ApiPropertyOptional()
  company?: string;

  @ApiProperty()
  addressLine1: string;

  @ApiPropertyOptional()
  addressLine2?: string;

  @ApiProperty()
  city: string;

  @ApiPropertyOptional()
  state?: string;

  @ApiProperty()
  postalCode: string;

  @ApiProperty()
  country: string;

  @ApiPropertyOptional()
  phone?: string;
}

export class AppliedCouponDto {
  @ApiProperty()
  code: string;

  @ApiProperty()
  type: string;

  @ApiProperty()
  discountAmount: number;
}

export class CheckoutSummaryDto {
  @ApiProperty({ type: [VendorCartGroupDto] })
  items: VendorCartGroupDto[];

  @ApiProperty()
  subtotal: number;

  @ApiProperty()
  shippingCost: number;

  @ApiProperty()
  taxAmount: number;

  @ApiProperty()
  taxRate: number;

  @ApiProperty()
  couponDiscount: number;

  @ApiPropertyOptional({ type: AppliedCouponDto })
  appliedCoupon?: AppliedCouponDto;

  @ApiProperty()
  total: number;

  @ApiProperty()
  totalItems: number;

  @ApiProperty()
  totalQuantity: number;

  @ApiPropertyOptional({ type: AddressResponseDto })
  shippingAddress?: AddressResponseDto;
}

export class CheckoutSessionResponseDto {
  @ApiProperty()
  sessionId: string;

  @ApiProperty()
  paymentIntentId: string;

  @ApiProperty()
  clientSecret: string;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  currency: string;

  @ApiProperty({ type: CheckoutSummaryDto })
  summary: CheckoutSummaryDto;

  @ApiProperty()
  expiresAt: Date;

  @ApiProperty()
  createdAt: Date;
}

export class CheckoutSummaryResponseDto extends CheckoutSummaryDto {}

export class CheckoutPaymentIntentResponseDto {
  @ApiProperty()
  orderId: string;

  @ApiProperty()
  orderNumber: string;

  @ApiProperty()
  paymentIntentId: string;

  @ApiProperty()
  clientSecret: string;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  status: string;
}
