import { IsEnum, IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ProductStatus } from '@prisma/client';

export class ModerateProductDto {
  @ApiPropertyOptional({
    description: 'Rejection reason (required if rejecting)',
    example: 'Product images are of poor quality',
  })
  @IsString()
  @IsOptional()
  reason?: string;

  @ApiPropertyOptional({
    description: 'Additional moderation notes',
    example: 'Requested vendor to update product description',
  })
  @IsString()
  @IsOptional()
  notes?: string;
}
