import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsInt, Min } from 'class-validator';

export class MoveCategoryDto {
  @ApiPropertyOptional({
    description: 'New parent category ID (null for root level)',
    example: 'clx123456789',
  })
  @IsOptional()
  @IsString()
  newParentId?: string | null;

  @ApiPropertyOptional({
    description: 'New display order',
    example: 5,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  newOrder?: number;
}
