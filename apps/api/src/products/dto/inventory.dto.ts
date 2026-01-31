import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNumber,
  IsOptional,
  IsString,
  IsEnum,
  IsUUID,
  Min,
  Max,
  IsBoolean,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

/**
 * Inventory adjustment types
 */
export enum InventoryAdjustmentType {
  MANUAL = 'MANUAL',
  ORDER = 'ORDER',
  ORDER_CANCEL = 'ORDER_CANCEL',
  RETURN = 'RETURN',
  DAMAGE = 'DAMAGE',
  LOST = 'LOST',
  RESTOCK = 'RESTOCK',
  CORRECTION = 'CORRECTION',
}

/**
 * DTO for adjusting product inventory
 */
export class AdjustInventoryDto {
  @ApiProperty({
    description: 'Stock adjustment amount (positive to add, negative to subtract)',
    example: 50,
  })
  @IsNumber()
  @Min(-1000000, { message: 'Adjustment cannot be less than -1,000,000' })
  @Max(1000000, { message: 'Adjustment cannot exceed 1,000,000' })
  quantity: number;

  @ApiProperty({
    description: 'Type of inventory adjustment',
    enum: InventoryAdjustmentType,
    example: InventoryAdjustmentType.RESTOCK,
  })
  @IsEnum(InventoryAdjustmentType)
  type: InventoryAdjustmentType;

  @ApiProperty({
    description: 'Reason for inventory adjustment',
    example: 'New shipment received from supplier',
  })
  @IsString()
  reason: string;

  @ApiPropertyOptional({
    description: 'Reference number (e.g., PO number, invoice number)',
    example: 'PO-2024-001',
  })
  @IsOptional()
  @IsString()
  referenceNumber?: string;

  @ApiPropertyOptional({
    description: 'Additional notes about the adjustment',
    example: 'Received from warehouse A',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}

/**
 * DTO for adjusting variant inventory
 */
export class AdjustVariantInventoryDto extends AdjustInventoryDto {
  @ApiProperty({
    description: 'Product variant ID',
    example: 'clm123abc456def789',
  })
  @IsUUID()
  variantId: string;
}

/**
 * DTO for bulk inventory adjustment
 */
export class BulkAdjustInventoryDto {
  @ApiProperty({
    description: 'Array of inventory adjustments',
    type: [AdjustVariantInventoryDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdjustVariantInventoryDto)
  adjustments: AdjustVariantInventoryDto[];
}

/**
 * DTO for setting product inventory levels
 */
export class SetInventoryDto {
  @ApiProperty({
    description: 'New stock quantity',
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
  lowStockThreshold?: number;

  @ApiPropertyOptional({
    description: 'Enable/disable inventory tracking',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  trackInventory?: boolean;

  @ApiPropertyOptional({
    description: 'Reason for inventory update',
    example: 'Physical inventory count',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}

/**
 * DTO for variant inventory update
 */
export class SetVariantInventoryDto {
  @ApiProperty({
    description: 'Product variant ID',
    example: 'clm123abc456def789',
  })
  @IsUUID()
  variantId: string;

  @ApiProperty({
    description: 'New stock quantity',
    example: 50,
    minimum: 0,
  })
  @IsNumber()
  @Min(0)
  @Max(1000000)
  stock: number;

  @ApiPropertyOptional({
    description: 'Low stock threshold for this variant',
    example: 5,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  lowStockThreshold?: number;

  @ApiPropertyOptional({
    description: 'Reason for inventory update',
    example: 'Physical count adjustment',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}

/**
 * DTO for querying inventory history
 */
export class InventoryHistoryQueryDto {
  @ApiPropertyOptional({
    description: 'Page number',
    example: 1,
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Items per page',
    example: 20,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiPropertyOptional({
    description: 'Filter by adjustment type',
    enum: InventoryAdjustmentType,
  })
  @IsOptional()
  @IsEnum(InventoryAdjustmentType)
  type?: InventoryAdjustmentType;

  @ApiPropertyOptional({
    description: 'Filter by product ID',
    example: 'clm123abc456def789',
  })
  @IsOptional()
  @IsUUID()
  productId?: string;

  @ApiPropertyOptional({
    description: 'Filter by variant ID',
    example: 'clm123abc456def789',
  })
  @IsOptional()
  @IsUUID()
  variantId?: string;

  @ApiPropertyOptional({
    description: 'Start date for filtering',
    example: '2024-01-01T00:00:00Z',
  })
  @IsOptional()
  @Type(() => Date)
  startDate?: Date;

  @ApiPropertyOptional({
    description: 'End date for filtering',
    example: '2024-12-31T23:59:59Z',
  })
  @IsOptional()
  @Type(() => Date)
  endDate?: Date;
}

/**
 * DTO for low stock alert settings
 */
export class LowStockAlertDto {
  @ApiProperty({
    description: 'Low stock threshold',
    example: 10,
    minimum: 0,
  })
  @IsNumber()
  @Min(0)
  @Max(10000)
  threshold: number;

  @ApiPropertyOptional({
    description: 'Enable email notifications',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  emailNotifications?: boolean;
}

/**
 * Response DTO for inventory adjustment
 */
export class InventoryAdjustmentResponseDto {
  @ApiProperty({ description: 'Adjustment ID' })
  id: string;

  @ApiProperty({ description: 'Product ID' })
  productId: string;

  @ApiProperty({ description: 'Variant ID (if applicable)' })
  variantId: string | null;

  @ApiProperty({ description: 'Adjustment type', enum: InventoryAdjustmentType })
  type: InventoryAdjustmentType;

  @ApiProperty({ description: 'Quantity changed' })
  quantityChange: number;

  @ApiProperty({ description: 'Stock before adjustment' })
  stockBefore: number;

  @ApiProperty({ description: 'Stock after adjustment' })
  stockAfter: number;

  @ApiProperty({ description: 'Reason for adjustment' })
  reason: string;

  @ApiProperty({ description: 'Reference number (if any)' })
  referenceNumber: string | null;

  @ApiProperty({ description: 'Additional notes' })
  notes: string | null;

  @ApiProperty({ description: 'User who performed the adjustment' })
  performedBy: string;

  @ApiProperty({ description: 'Adjustment timestamp' })
  createdAt: Date;
}

/**
 * Response DTO for low stock alerts
 */
export class LowStockAlertResponseDto {
  @ApiProperty({ description: 'Product ID' })
  productId: string;

  @ApiProperty({ description: 'Product name' })
  productName: string;

  @ApiProperty({ description: 'Variant ID (if applicable)' })
  variantId: string | null;

  @ApiProperty({ description: 'Variant name (if applicable)' })
  variantName: string | null;

  @ApiProperty({ description: 'Current stock level' })
  currentStock: number;

  @ApiProperty({ description: 'Low stock threshold' })
  threshold: number;

  @ApiProperty({ description: 'Stock difference from threshold' })
  stockDeficit: number;

  @ApiProperty({ description: 'SKU' })
  sku: string | null;

  @ApiProperty({ description: 'Vendor ID' })
  vendorId: string;

  @ApiProperty({ description: 'Is out of stock' })
  isOutOfStock: boolean;
}

/**
 * Response DTO for inventory statistics
 */
export class InventoryStatsResponseDto {
  @ApiProperty({ description: 'Total products' })
  totalProducts: number;

  @ApiProperty({ description: 'Total variants' })
  totalVariants: number;

  @ApiProperty({ description: 'Total stock value' })
  totalStockValue: number;

  @ApiProperty({ description: 'Total items in stock' })
  totalItemsInStock: number;

  @ApiProperty({ description: 'Products with low stock' })
  lowStockCount: number;

  @ApiProperty({ description: 'Out of stock products' })
  outOfStockCount: number;

  @ApiProperty({ description: 'Average stock per product' })
  averageStock: number;

  @ApiProperty({ description: 'Products with tracking enabled' })
  trackedProducts: number;
}
