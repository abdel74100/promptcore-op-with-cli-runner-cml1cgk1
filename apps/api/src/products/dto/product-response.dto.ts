import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ProductStatus } from '@prisma/client';

export class ProductImageDto {
  @ApiProperty({ description: 'Image ID', example: 'clx123456789' })
  id: string;

  @ApiProperty({ description: 'Image URL', example: 'https://example.com/product.jpg' })
  url: string;

  @ApiProperty({ description: 'Alt text', example: 'Product image' })
  alt: string;

  @ApiProperty({ description: 'Is primary image', example: true })
  isPrimary: boolean;

  @ApiProperty({ description: 'Display order', example: 1 })
  order: number;
}

export class ProductVariantDto {
  @ApiProperty({ description: 'Variant ID', example: 'clx123456789' })
  id: string;

  @ApiProperty({ description: 'Variant name', example: 'Red - Large' })
  name: string;

  @ApiProperty({ description: 'SKU', example: 'PROD-001-RL' })
  sku: string;

  @ApiProperty({ description: 'Price', example: 29.99 })
  price: number;

  @ApiPropertyOptional({ description: 'Compare at price', example: 39.99 })
  compareAtPrice?: number;

  @ApiProperty({ description: 'Stock quantity', example: 50 })
  stock: number;

  @ApiPropertyOptional({ description: 'Variant image URL' })
  image?: string;

  @ApiProperty({ description: 'Is active', example: true })
  isActive: boolean;

  @ApiPropertyOptional({ description: 'Variant attributes', example: { color: 'Red', size: 'Large' } })
  attributes?: Record<string, any>;
}

export class ProductVendorDto {
  @ApiProperty({ description: 'Vendor ID', example: 'clx123456789' })
  id: string;

  @ApiProperty({ description: 'Business name', example: 'Orient Artisans' })
  businessName: string;

  @ApiProperty({ description: 'Vendor slug', example: 'orient-artisans' })
  slug: string;

  @ApiPropertyOptional({ description: 'Vendor logo URL' })
  logo?: string;

  @ApiProperty({ description: 'Vendor rating', example: 4.5 })
  rating: number;

  @ApiProperty({ description: 'Total reviews', example: 150 })
  totalReviews: number;
}

export class ProductCategoryDto {
  @ApiProperty({ description: 'Category ID', example: 'clx123456789' })
  id: string;

  @ApiProperty({ description: 'Category name', example: 'Vêtements' })
  name: string;

  @ApiProperty({ description: 'Category slug', example: 'vetements' })
  slug: string;
}

export class ProductResponseDto {
  @ApiProperty({ description: 'Product ID', example: 'clx123456789' })
  id: string;

  @ApiProperty({ description: 'Product name', example: 'Traditional Kaftan' })
  name: string;

  @ApiProperty({ description: 'URL-friendly slug', example: 'traditional-kaftan' })
  slug: string;

  @ApiProperty({ description: 'Product description', example: 'Beautiful handmade kaftan' })
  description: string;

  @ApiPropertyOptional({ description: 'Short description for listings' })
  shortDescription?: string;

  @ApiProperty({ description: 'Base price', example: 89.99 })
  price: number;

  @ApiPropertyOptional({ description: 'Compare at price (original price)', example: 129.99 })
  compareAtPrice?: number;

  @ApiProperty({ description: 'Cost per item (for vendor)', example: 45.00 })
  costPerItem: number;

  @ApiProperty({ description: 'Stock quantity', example: 100 })
  stock: number;

  @ApiProperty({ description: 'SKU', example: 'KAFTAN-001' })
  sku: string;

  @ApiPropertyOptional({ description: 'Barcode', example: '123456789012' })
  barcode?: string;

  @ApiProperty({ description: 'Product status', enum: ProductStatus, example: 'ACTIVE' })
  status: ProductStatus;

  @ApiProperty({ description: 'Is featured product', example: false })
  isFeatured: boolean;

  @ApiPropertyOptional({ description: 'Weight in grams', example: 500 })
  weight?: number;

  @ApiPropertyOptional({ description: 'Length in cm', example: 120 })
  length?: number;

  @ApiPropertyOptional({ description: 'Width in cm', example: 80 })
  width?: number;

  @ApiPropertyOptional({ description: 'Height in cm', example: 5 })
  height?: number;

  @ApiPropertyOptional({ description: 'Product tags', example: ['traditional', 'handmade', 'kaftan'] })
  tags?: string[];

  @ApiPropertyOptional({ description: 'SEO meta title' })
  metaTitle?: string;

  @ApiPropertyOptional({ description: 'SEO meta description' })
  metaDescription?: string;

  @ApiPropertyOptional({ description: 'SEO meta keywords' })
  metaKeywords?: string[];

  @ApiProperty({ description: 'Product rating', example: 4.5 })
  rating: number;

  @ApiProperty({ description: 'Total reviews', example: 25 })
  totalReviews: number;

  @ApiProperty({ description: 'Total sales', example: 150 })
  totalSales: number;

  @ApiProperty({ description: 'View count', example: 1250 })
  viewCount: number;

  @ApiPropertyOptional({ description: 'Additional metadata' })
  metadata?: Record<string, any>;

  @ApiProperty({ description: 'Creation date', example: '2024-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update date', example: '2024-01-01T00:00:00.000Z' })
  updatedAt: Date;

  @ApiPropertyOptional({ description: 'Product vendor', type: ProductVendorDto })
  vendor?: ProductVendorDto;

  @ApiPropertyOptional({ description: 'Product category', type: ProductCategoryDto })
  category?: ProductCategoryDto;

  @ApiPropertyOptional({ description: 'Product images', type: [ProductImageDto] })
  images?: ProductImageDto[];

  @ApiPropertyOptional({ description: 'Product variants', type: [ProductVariantDto] })
  variants?: ProductVariantDto[];
}

export class ProductListResponseDto {
  @ApiProperty({ description: 'Products', type: [ProductResponseDto] })
  data: ProductResponseDto[];

  @ApiProperty({
    description: 'Pagination info',
    example: { page: 1, limit: 10, total: 100, totalPages: 10 },
  })
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
