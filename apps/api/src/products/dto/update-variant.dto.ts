import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsNumber, Min, IsBoolean, MaxLength } from 'class-validator';

export class UpdateVariantDto {
  @ApiPropertyOptional({
    description: 'Variant name',
    example: 'Red - Large',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;

  @ApiPropertyOptional({
    description: 'Variant SKU',
    example: 'PROD-001-RED-L',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  sku?: string;

  @ApiPropertyOptional({
    description: 'Stock quantity',
    example: 50,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  stock?: number;

  @ApiPropertyOptional({
    description: 'Additional price for this variant',
    example: 5.0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  priceAdjustment?: number;

  @ApiPropertyOptional({
    description: 'Variant image URL',
    example: 'https://example.com/products/variant-red-large.jpg',
  })
  @IsOptional()
  @IsString()
  image?: string;

  @ApiPropertyOptional({
    description: 'Is variant active',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Variant attributes (color, size, etc.)',
    example: { color: 'Red', size: 'Large' },
  })
  @IsOptional()
  attributes?: Record<string, string>;
}
