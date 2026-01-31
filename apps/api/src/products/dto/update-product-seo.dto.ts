import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsArray, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';

/**
 * DTO for updating product SEO metadata
 */
export class UpdateProductSeoDto {
  @ApiPropertyOptional({
    description: 'SEO meta title',
    example: 'Buy Traditional Moroccan Caftan - Handcrafted Premium Quality',
    maxLength: 200,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'Meta title must not exceed 200 characters' })
  @Transform(({ value }) => value?.trim())
  metaTitle?: string;

  @ApiPropertyOptional({
    description: 'SEO meta description',
    example: 'Shop authentic handcrafted Moroccan caftans with intricate embroidery. Premium quality silk fabric.',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Meta description must not exceed 500 characters' })
  @Transform(({ value }) => value?.trim())
  metaDescription?: string;

  @ApiPropertyOptional({
    description: 'SEO meta keywords',
    example: ['moroccan caftan', 'traditional dress', 'handmade clothing', 'silk caftan'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => value?.map((v: string) => v.toLowerCase().trim()))
  metaKeywords?: string[];

  @ApiPropertyOptional({
    description: 'Custom URL slug (must be unique)',
    example: 'traditional-moroccan-caftan-blue',
    maxLength: 200,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'Slug must not exceed 200 characters' })
  @Transform(({ value }) => value?.toLowerCase().trim().replace(/\s+/g, '-'))
  slug?: string;
}
