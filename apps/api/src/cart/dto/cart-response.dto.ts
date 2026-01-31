import { ApiProperty } from '@nestjs/swagger';

export class CartItemResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  productId: string;

  @ApiProperty()
  productName: string;

  @ApiProperty()
  productSlug: string;

  @ApiProperty({ required: false })
  productImage?: string;

  @ApiProperty()
  vendorId: string;

  @ApiProperty()
  vendorName: string;

  @ApiProperty()
  vendorSlug: string;

  @ApiProperty({ required: false })
  variantId?: string;

  @ApiProperty({ required: false })
  variantName?: string;

  @ApiProperty()
  quantity: number;

  @ApiProperty()
  price: number;

  @ApiProperty({ required: false })
  compareAtPrice?: number;

  @ApiProperty()
  stock: number;

  @ApiProperty()
  isAvailable: boolean;

  @ApiProperty()
  subtotal: number;

  @ApiProperty({ required: false })
  discount?: number;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class VendorCartGroupDto {
  @ApiProperty()
  vendorId: string;

  @ApiProperty()
  vendorName: string;

  @ApiProperty()
  vendorSlug: string;

  @ApiProperty({ required: false })
  vendorLogo?: string;

  @ApiProperty({ type: [CartItemResponseDto] })
  items: CartItemResponseDto[];

  @ApiProperty()
  itemCount: number;

  @ApiProperty()
  subtotal: number;

  @ApiProperty()
  discount: number;

  @ApiProperty()
  total: number;
}

export class CartResponseDto {
  @ApiProperty({ type: [VendorCartGroupDto] })
  vendors: VendorCartGroupDto[];

  @ApiProperty()
  totalItems: number;

  @ApiProperty()
  totalQuantity: number;

  @ApiProperty()
  subtotal: number;

  @ApiProperty()
  discount: number;

  @ApiProperty()
  total: number;

  @ApiProperty()
  updatedAt: Date;
}

export class CartSummaryDto {
  @ApiProperty()
  itemCount: number;

  @ApiProperty()
  totalQuantity: number;

  @ApiProperty()
  total: number;
}
