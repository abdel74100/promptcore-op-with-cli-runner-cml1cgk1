import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsEnum, IsBoolean, IsNumber, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ProductStatus } from '@prisma/client';

export enum StockLevel {
  OUT_OF_STOCK = 'out_of_stock',
  LOW_STOCK = 'low_stock',
  IN_STOCK = 'in_stock',
  OVERSTOCKED = 'overstocked',
}

/**
 * DTO for querying inventory
 */
export class InventoryQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by stock level',
    enum: StockLevel,
    example: StockLevel.LOW_STOCK,
  })
  @IsOptional()
  @IsEnum(StockLevel)
  stockLevel?: StockLevel;

  @ApiPropertyOptional({
    description: 'Filter by product status',
    enum: ProductStatus,
    example: ProductStatus.ACTIVE,
  })
  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;

  @ApiPropertyOptional({
    description: 'Filter by vendor ID',
    example: 'vendor_123',
  })
  @IsOptional()
  vendorId?: string;

  @ApiPropertyOptional({
    description: 'Filter by category ID',
    example: 'category_123',
  })
  @IsOptional()
  categoryId?: string;

  @ApiPropertyOptional({
    description: 'Search by product name or SKU',
    example: 'Leather Bag',
  })
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({
    description: 'Only include products with tracking enabled',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  trackingEnabled?: boolean;

  @ApiPropertyOptional({
    description: 'Page number',
    example: 1,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Items per page',
    example: 20,
    default: 20,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number = 20;
}
