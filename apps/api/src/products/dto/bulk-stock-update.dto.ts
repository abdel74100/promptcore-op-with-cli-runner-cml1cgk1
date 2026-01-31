import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsNumber, IsOptional, IsString, IsUUID, Min, ValidateNested } from 'class-validator';

/**
 * Individual stock update item
 */
export class StockUpdateItem {
  @ApiProperty({
    description: 'Product or variant ID',
    example: 'cuid123',
  })
  @IsUUID()
  id: string;

  @ApiProperty({
    description: 'New stock quantity',
    example: 100,
    minimum: 0,
  })
  @IsNumber()
  @Min(0)
  stock: number;

  @ApiProperty({
    description: 'Type of entity (product or variant)',
    example: 'product',
    enum: ['product', 'variant'],
  })
  @IsString()
  type: 'product' | 'variant';
}

/**
 * DTO for bulk stock updates
 */
export class BulkStockUpdateDto {
  @ApiProperty({
    description: 'List of stock updates',
    type: [StockUpdateItem],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StockUpdateItem)
  items: StockUpdateItem[];

  @ApiProperty({
    description: 'Reason for bulk stock update',
    example: 'Monthly inventory reconciliation',
    required: false,
  })
  @IsOptional()
  @IsString()
  reason?: string;
}
