import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, MaxLength, IsBoolean, IsInt, Min, IsUrl, IsObject } from 'class-validator';

export class UpdateCategoryDto {
  @ApiPropertyOptional({
    description: 'Category name',
    example: 'Updated Category',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Name must not exceed 100 characters' })
  name?: string;

  @ApiPropertyOptional({
    description: 'Category URL-friendly slug',
    example: 'updated-category',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120, { message: 'Slug must not exceed 120 characters' })
  slug?: string;

  @ApiPropertyOptional({
    description: 'Category description',
    example: 'An updated description for this category',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000, { message: 'Description must not exceed 1000 characters' })
  description?: string;

  @ApiPropertyOptional({
    description: 'Category image URL',
    example: 'https://example.com/images/category.jpg',
  })
  @IsOptional()
  @IsUrl({}, { message: 'Please provide a valid image URL' })
  image?: string;

  @ApiPropertyOptional({
    description: 'Parent category ID for hierarchy',
    example: 'clx123456789',
  })
  @IsOptional()
  @IsString()
  parentId?: string;

  @ApiPropertyOptional({
    description: 'Display order (lower numbers appear first)',
    example: 10,
    default: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;

  @ApiPropertyOptional({
    description: 'Is category active',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Additional metadata as JSON',
    example: { featured: true, color: '#FF5733' },
  })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}
