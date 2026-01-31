import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNumber,
  IsInt,
  IsOptional,
  IsBoolean,
  Min,
  IsObject,
  ValidateNested,
  IsArray,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateVariantDto {
  @ApiProperty({
    description: 'Variant SKU (Stock Keeping Unit)',
    example: 'KAFTAN-RED-L',
  })
  @IsString()
  sku: string;

  @ApiProperty({
    description: 'Variant name',
    example: 'Red Kaftan - Large',
  })
  @IsString()
  name: string;

  @ApiProperty({
    description: 'Variant price',
    example: 89.99,
    minimum: 0,
  })
  @IsNumber()
  @Min(0)
  price: number;

  @ApiPropertyOptional({
    description: 'Compare at price (original price for discounts)',
    example: 129.99,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  compareAtPrice?: number;

  @ApiPropertyOptional({
    description: 'Cost per item',
    example: 45.00,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  costPerItem?: number;

  @ApiProperty({
    description: 'Stock quantity',
    example: 25,
    minimum: 0,
  })
  @IsInt()
  @Min(0)
  stock: number;

  @ApiPropertyOptional({
    description: 'Low stock threshold for alerts',
    example: 5,
    minimum: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  lowStockThreshold?: number;

  @ApiPropertyOptional({
    description: 'Variant weight in grams',
    example: 500,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  weight?: number;

  @ApiPropertyOptional({
    description: 'Variant dimensions (length x width x height in cm)',
    example: { length: 30, width: 20, height: 5 },
  })
  @IsOptional()
  @IsObject()
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };

  @ApiPropertyOptional({
    description: 'Variant options (e.g., color, size)',
    example: { color: 'Red', size: 'Large' },
  })
  @IsOptional()
  @IsObject()
  options?: Record<string, string>;

  @ApiPropertyOptional({
    description: 'Variant image URLs',
    example: ['https://example.com/variant1.jpg'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[];

  @ApiPropertyOptional({
    description: 'Barcode',
    example: '123456789012',
  })
  @IsOptional()
  @IsString()
  barcode?: string;

  @ApiPropertyOptional({
    description: 'Is variant available for sale',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @ApiPropertyOptional({
    description: 'Additional metadata',
    example: { material: 'Silk', origin: 'Morocco' },
  })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class CreateProductWithVariantsDto {
  @ApiProperty({
    description: 'Product variants',
    type: [CreateVariantDto],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateVariantDto)
  variants: CreateVariantDto[];
}
