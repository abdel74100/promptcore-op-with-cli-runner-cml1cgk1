import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

/**
 * DTO for updating product visibility settings
 */
export class UpdateProductVisibilityDto {
  @ApiProperty({
    description: 'Is product visible to customers',
    example: true,
  })
  @IsBoolean()
  @IsNotEmpty({ message: 'Visibility status is required' })
  isVisible: boolean;

  @ApiProperty({
    description: 'Is product featured on homepage',
    example: false,
  })
  @IsBoolean()
  @IsNotEmpty({ message: 'Featured status is required' })
  isFeatured: boolean;

  @ApiPropertyOptional({
    description: 'Reason for visibility change (for audit)',
    example: 'Out of stock - temporarily hidden',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Reason must not exceed 500 characters' })
  reason?: string;
}
