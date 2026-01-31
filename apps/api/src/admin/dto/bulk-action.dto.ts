import { IsArray, IsEnum, IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ProductStatus, ReviewStatus, VendorStatus } from '@prisma/client';

export class BulkActionDto {
  @ApiProperty({ description: 'Array of IDs to perform action on' })
  @IsArray()
  @IsString({ each: true })
  ids: string[];

  @ApiPropertyOptional({ description: 'Reason for bulk action' })
  @IsString()
  @IsOptional()
  reason?: string;
}

export class BulkProductActionDto extends BulkActionDto {
  @ApiProperty({ description: 'Product status to set', enum: ProductStatus })
  @IsEnum(ProductStatus)
  status: ProductStatus;
}

export class BulkReviewActionDto extends BulkActionDto {
  @ApiProperty({ description: 'Review status to set', enum: ReviewStatus })
  @IsEnum(ReviewStatus)
  status: ReviewStatus;
}
