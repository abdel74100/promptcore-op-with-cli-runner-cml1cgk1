import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNumber,
  Min,
  Max,
  IsOptional,
  ValidateIf,
} from 'class-validator';

/**
 * DTO for updating product pricing
 */
export class UpdateProductPricingDto {
  @ApiProperty({
    description: 'New product price',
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
  @ValidateIf((o) => o.compareAtPrice !== null)
  compareAtPrice?: number | null;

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
}
