import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Min, Max } from 'class-validator';

/**
 * DTO for updating product stock
 */
export class UpdateProductStockDto {
  @ApiProperty({
    description: 'Stock quantity to set',
    example: 100,
    minimum: 0,
  })
  @IsNumber()
  @Min(0, { message: 'Stock must be zero or positive' })
  @Max(1000000, { message: 'Stock cannot exceed 1,000,000' })
  stock: number;

  @ApiPropertyOptional({
    description: 'Low stock alert threshold',
    example: 10,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'Low stock alert must be zero or positive' })
  @Max(10000, { message: 'Low stock alert cannot exceed 10,000' })
  lowStockAlert?: number;

  @ApiPropertyOptional({
    description: 'Reason for stock update',
    example: 'New inventory received',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}

/**
 * DTO for adjusting product stock (increment/decrement)
 */
export class AdjustProductStockDto {
  @ApiProperty({
    description: 'Stock adjustment amount (positive to add, negative to subtract)',
    example: 50,
  })
  @IsNumber()
  @Min(-1000000, { message: 'Adjustment cannot be less than -1,000,000' })
  @Max(1000000, { message: 'Adjustment cannot exceed 1,000,000' })
  adjustment: number;

  @ApiPropertyOptional({
    description: 'Reason for stock adjustment',
    example: 'Inventory count correction',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}
