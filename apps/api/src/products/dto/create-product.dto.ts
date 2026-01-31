import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsArray,
  IsEnum,
  MinLength,
  MaxLength,
  Min,
  Max,
  IsObject,
  ValidateNested,
  ArrayMinSize,
  IsUrl,
  IsNotEmpty,
  Matches,
  IsDateString,
  ValidateIf,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ProductStatus } from '@prisma/client';

/**
 * DTO for product dimensions
 */
export class ProductDimensionsDto {
  @ApiProperty({
    description: 'Length in centimeters',
    example: 30,
    minimum: 0,
  })
  @IsNumber()
  @Min(0, { message: 'Length must be a positive number' })
  @Max(10000, { message: 'Length cannot exceed 10000 cm' })
  length: number;

  @ApiProperty({
    description: 'Width in centimeters',
    example: 20,
    minimum: 0,
  })
  @IsNumber()
  @Min(0, { message: 'Width must be a positive number' })
  @Max(10000, { message: 'Width cannot exceed 10000 cm' })
  width: number;

  @ApiProperty({
    description: 'Height in centimeters',
    example: 5,
    minimum: 0,
  })
  @IsNumber()
  @Min(0, { message: 'Height must be a positive number' })
  @Max(10000, { message: 'Height cannot exceed 10000 cm' })
  height: number;
}

/**
 * DTO for creating a product variant
 */
export class CreateProductVariantDto {
  @ApiProperty({
    description: 'Variant name (e.g., "Red / Large")',
    example: 'Blue Caftan - Medium',
    minLength: 1,
    maxLength: 200,
  })
  @IsString()
  @IsNotEmpty({ message: 'Variant name is required' })
  @MinLength(1, { message: 'Variant name cannot be empty' })
  @MaxLength(200, { message: 'Variant name must not exceed 200 characters' })
  @Transform(({ value }) => value?.trim())
  name: string;

  @ApiProperty({
    description: 'Variant SKU (Stock Keeping Unit)',
    example: 'CAFTAN-BLUE-M',
    minLength: 2,
    maxLength: 100,
  })
  @IsString()
  @IsNotEmpty({ message: 'Variant SKU is required' })
  @MinLength(2, { message: 'SKU must be at least 2 characters' })
  @MaxLength(100, { message: 'SKU must not exceed 100 characters' })
  @Matches(/^[A-Z0-9\-_]+$/i, {
    message: 'SKU can only contain letters, numbers, hyphens, and underscores',
  })
  @Transform(({ value }) => value?.toUpperCase().trim())
  sku: string;

  @ApiPropertyOptional({
    description: 'Variant barcode',
    example: '1234567890123',
  })
  @IsOptional()
  @IsString()
  @MinLength(8, { message: 'Barcode must be at least 8 characters' })
  @MaxLength(50, { message: 'Barcode must not exceed 50 characters' })
  @Transform(({ value }) => value?.trim())
  barcode?: string;

  @ApiProperty({
    description: 'Variant price (overrides product base price)',
    example: 89.99,
    minimum: 0,
  })
  @IsNumber()
  @Min(0, { message: 'Price must be a positive number' })
  @Max(1000000, { message: 'Price cannot exceed 1,000,000' })
  price: number;

  @ApiPropertyOptional({
    description: 'Compare at price (original price for showing discounts)',
    example: 129.99,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'Compare at price must be a positive number' })
  @Max(1000000, { message: 'Compare at price cannot exceed 1,000,000' })
  compareAtPrice?: number;

  @ApiProperty({
    description: 'Stock quantity for this variant',
    example: 25,
    minimum: 0,
  })
  @IsNumber()
  @Min(0, { message: 'Stock must be zero or positive' })
  @Max(1000000, { message: 'Stock cannot exceed 1,000,000' })
  stock: number;

  @ApiPropertyOptional({
    description: 'Variant image URL',
    example: 'https://cdn.example.com/products/blue-caftan-m.jpg',
  })
  @IsOptional()
  @IsString()
  @IsUrl({}, { message: 'Please provide a valid image URL' })
  image?: string;

  @ApiProperty({
    description: 'Variant attributes (e.g., color, size, material)',
    example: { color: 'Blue', size: 'Medium', material: 'Silk' },
  })
  @IsObject({ message: 'Attributes must be a valid object' })
  @IsNotEmpty({ message: 'At least one attribute is required' })
  attributes: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Is variant active and available for purchase',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Display order (lower numbers appear first)',
    example: 0,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'Order must be zero or positive' })
  order?: number;
}

/**
 * DTO for creating a new product
 */
export class CreateProductDto {
  @ApiProperty({
    description: 'Product name',
    example: 'Traditional Moroccan Caftan',
    minLength: 2,
    maxLength: 200,
  })
  @IsString()
  @IsNotEmpty({ message: 'Product name is required' })
  @MinLength(2, { message: 'Product name must be at least 2 characters' })
  @MaxLength(200, { message: 'Product name must not exceed 200 characters' })
  @Transform(({ value }) => value?.trim())
  name: string;

  @ApiProperty({
    description: 'Detailed product description',
    example: 'Handcrafted traditional Moroccan caftan with intricate embroidery and premium silk fabric',
    minLength: 10,
  })
  @IsString()
  @IsNotEmpty({ message: 'Product description is required' })
  @MinLength(10, { message: 'Description must be at least 10 characters' })
  @MaxLength(10000, { message: 'Description must not exceed 10,000 characters' })
  @Transform(({ value }) => value?.trim())
  description: string;

  @ApiPropertyOptional({
    description: 'Short description for product listings',
    example: 'Handcrafted Moroccan caftan with intricate embroidery',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Short description must not exceed 500 characters' })
  @Transform(({ value }) => value?.trim())
  shortDescription?: string;

  @ApiProperty({
    description: 'Category ID',
    example: 'clx123456789',
  })
  @IsString()
  @IsNotEmpty({ message: 'Category ID is required' })
  categoryId: string;

  @ApiProperty({
    description: 'Base product price',
    example: 99.99,
    minimum: 0,
  })
  @IsNumber()
  @Min(0, { message: 'Price must be a positive number' })
  @Max(1000000, { message: 'Price cannot exceed 1,000,000' })
  price: number;

  @ApiPropertyOptional({
    description: 'Compare at price (original price for showing discounts)',
    example: 149.99,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'Compare at price must be a positive number' })
  @Max(1000000, { message: 'Compare at price cannot exceed 1,000,000' })
  compareAtPrice?: number;

  @ApiPropertyOptional({
    description: 'Cost price (for vendor margin calculation)',
    example: 50.00,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'Cost must be a positive number' })
  @Max(1000000, { message: 'Cost cannot exceed 1,000,000' })
  cost?: number;

  @ApiPropertyOptional({
    description: 'Product SKU (Stock Keeping Unit)',
    example: 'CAFTAN-001',
    minLength: 2,
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'SKU must be at least 2 characters' })
  @MaxLength(100, { message: 'SKU must not exceed 100 characters' })
  @Matches(/^[A-Z0-9\-_]+$/i, {
    message: 'SKU can only contain letters, numbers, hyphens, and underscores',
  })
  @Transform(({ value }) => value?.toUpperCase().trim())
  sku?: string;

  @ApiPropertyOptional({
    description: 'Product barcode',
    example: '1234567890123',
  })
  @IsOptional()
  @IsString()
  @MinLength(8, { message: 'Barcode must be at least 8 characters' })
  @MaxLength(50, { message: 'Barcode must not exceed 50 characters' })
  @Transform(({ value }) => value?.trim())
  barcode?: string;

  @ApiPropertyOptional({
    description: 'Whether to track inventory for this product',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  trackInventory?: boolean;

  @ApiPropertyOptional({
    description: 'Stock quantity',
    example: 100,
    minimum: 0,
    default: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'Stock must be zero or positive' })
  @Max(1000000, { message: 'Stock cannot exceed 1,000,000' })
  stock?: number;

  @ApiPropertyOptional({
    description: 'Low stock alert threshold',
    example: 10,
    minimum: 0,
    default: 10,
  })
  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'Low stock alert must be zero or positive' })
  @Max(10000, { message: 'Low stock alert cannot exceed 10,000' })
  lowStockAlert?: number;

  @ApiPropertyOptional({
    description: 'Product weight in grams',
    example: 500,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'Weight must be a positive number' })
  @Max(1000000, { message: 'Weight cannot exceed 1,000,000 grams' })
  weight?: number;

  @ApiPropertyOptional({
    description: 'Product dimensions (length x width x height in cm)',
    type: ProductDimensionsDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => ProductDimensionsDto)
  dimensions?: ProductDimensionsDto;

  @ApiPropertyOptional({
    description: 'Product images (array of URLs)',
    example: ['https://cdn.example.com/product1.jpg', 'https://cdn.example.com/product2.jpg'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @IsUrl({}, { each: true, message: 'Each image must be a valid URL' })
  images?: string[];

  @ApiPropertyOptional({
    description: 'Featured image URL',
    example: 'https://cdn.example.com/featured.jpg',
  })
  @IsOptional()
  @IsString()
  @IsUrl({}, { message: 'Featured image must be a valid URL' })
  featuredImage?: string;

  @ApiPropertyOptional({
    description: 'Product video URL',
    example: 'https://youtube.com/watch?v=example',
  })
  @IsOptional()
  @IsString()
  @IsUrl({}, { message: 'Video must be a valid URL' })
  video?: string;

  @ApiPropertyOptional({
    description: 'SEO meta title',
    example: 'Buy Traditional Moroccan Caftan - Handcrafted Premium Quality',
    maxLength: 200,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'Meta title must not exceed 200 characters' })
  @Transform(({ value }) => value?.trim())
  metaTitle?: string;

  @ApiPropertyOptional({
    description: 'SEO meta description',
    example: 'Shop authentic handcrafted Moroccan caftans with intricate embroidery. Premium quality silk fabric.',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Meta description must not exceed 500 characters' })
  @Transform(({ value }) => value?.trim())
  metaDescription?: string;

  @ApiPropertyOptional({
    description: 'SEO meta keywords',
    example: ['moroccan caftan', 'traditional dress', 'handmade clothing', 'silk caftan'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => value?.map((v: string) => v.toLowerCase().trim()))
  metaKeywords?: string[];

  @ApiPropertyOptional({
    description: 'Product status',
    enum: ProductStatus,
    default: ProductStatus.DRAFT,
  })
  @IsOptional()
  @IsEnum(ProductStatus, { message: 'Invalid product status' })
  status?: ProductStatus;

  @ApiPropertyOptional({
    description: 'Is product visible to customers',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;

  @ApiPropertyOptional({
    description: 'Is product featured on homepage',
    example: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional({
    description: 'Is product ethically sourced (Orient Privé specialty)',
    example: true,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  isEthical?: boolean;

  @ApiPropertyOptional({
    description: 'Is this a private sale product',
    example: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  isPrivateSale?: boolean;

  @ApiPropertyOptional({
    description: 'Private sale start date (ISO 8601 format)',
    example: '2024-12-01T00:00:00.000Z',
  })
  @ValidateIf((o) => o.isPrivateSale === true)
  @IsDateString({}, { message: 'Private sale start must be a valid ISO 8601 date' })
  privateSaleStart?: string;

  @ApiPropertyOptional({
    description: 'Private sale end date (ISO 8601 format)',
    example: '2024-12-31T23:59:59.999Z',
  })
  @ValidateIf((o) => o.isPrivateSale === true)
  @IsDateString({}, { message: 'Private sale end must be a valid ISO 8601 date' })
  privateSaleEnd?: string;

  @ApiPropertyOptional({
    description: 'Product attributes (e.g., material, origin, care instructions)',
    example: { material: 'Silk', origin: 'Morocco', care: 'Hand wash only', pattern: 'Embroidered' },
  })
  @IsOptional()
  @IsObject()
  attributes?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Product tags for search and filtering',
    example: ['caftan', 'moroccan', 'traditional', 'handmade', 'silk'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => value?.map((v: string) => v.toLowerCase().trim()))
  tags?: string[];

  @ApiPropertyOptional({
    description: 'Additional product metadata',
    example: { artisan: 'Ahmed Benali', region: 'Fez', craftTime: '72 hours' },
  })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Product variants (colors, sizes, etc.)',
    type: [CreateProductVariantDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateProductVariantDto)
  variants?: CreateProductVariantDto[];
}
