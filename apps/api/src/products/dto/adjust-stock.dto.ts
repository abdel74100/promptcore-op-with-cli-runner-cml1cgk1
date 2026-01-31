import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, IsEnum, Min, Max } from 'class-validator';

/**
 * Enum for stock adjustment types
 */
export enum StockAdjustmentType {
  RESTOCK = 'RESTOCK',
  DAMAGE = 'DAMAGE',
  LOSS = 'LOSS',
  RETURN = 'RETURN',
  CORRECTION = 'CORRECTION',
  SALE = 'SALE',
  RESERVED = 'RESERVED',
  UNRESERVED = 'UNRESERVED',
}

/**
 * DTO for adjusting product stock (increment/decrement)
 */
export class AdjustStockDto {
  @ApiProperty({
    description: 'Stock adjustment amount (positive to add, negative to subtract)',
    example: 50,
  })
  @IsNumber()
  @Min(-1000000, { message: 'Adjustment cannot be less than -1,000,000' })
  @Max(1000000, { message: 'Adjustment cannot exceed 1,000,000' })
  adjustment: number;

  @ApiProperty({
    description: 'Type of stock adjustment',
    enum: StockAdjustmentType,
    example: StockAdjustmentType.RESTOCK,
  })
  @IsEnum(StockAdjustmentType)
  type: StockAdjustmentType;

  @ApiPropertyOptional({
    description: 'Reason for stock adjustment',
    example: 'Inventory count correction',
  })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({
    description: 'Reference number (e.g., order ID, return ID)',
    example: 'ORD-123456',
  })
  @IsOptional()
  @IsString()
  reference?: string;
}

/**
 * DTO for bulk stock adjustment
 */
export class BulkAdjustStockDto {
  @ApiProperty({
    description: 'Array of product IDs to adjust',
    example: ['prod_123', 'prod_456'],
    type: [String],
  })
  productIds: string[];

  @ApiProperty({
    description: 'Stock adjustment amount',
    example: 10,
  })
  @IsNumber()
  adjustment: number;

  @ApiProperty({
    description: 'Type of stock adjustment',
    enum: StockAdjustmentType,
  })
  @IsEnum(StockAdjustmentType)
  type: StockAdjustmentType;

  @ApiPropertyOptional({
    description: 'Reason for bulk adjustment',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}

/**
 * DTO for variant stock adjustment
 */
export class AdjustVariantStockDto {
  @ApiProperty({
    description: 'Stock adjustment amount',
    example: 25,
  })
  @IsNumber()
  adjustment: number;

  @ApiProperty({
    description: 'Type of stock adjustment',
    enum: StockAdjustmentType,
  })
  @IsEnum(StockAdjustmentType)
  type: StockAdjustmentType;

  @ApiPropertyOptional({
    description: 'Reason for adjustment',
  })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({
    description: 'Reference number',
  })
  @IsOptional()
  @IsString()
  reference?: string;
}
