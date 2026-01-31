import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsEnum, ArrayMinSize } from 'class-validator';
import { ProductStatus } from '@prisma/client';

export class BulkUpdateStatusDto {
  @ApiProperty({
    description: 'Array of product IDs to update',
    example: ['clx123', 'clx456', 'clx789'],
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'At least one product ID is required' })
  productIds: string[];

  @ApiProperty({
    description: 'New status to apply',
    enum: ProductStatus,
    example: ProductStatus.ACTIVE,
  })
  @IsEnum(ProductStatus)
  status: ProductStatus;
}
