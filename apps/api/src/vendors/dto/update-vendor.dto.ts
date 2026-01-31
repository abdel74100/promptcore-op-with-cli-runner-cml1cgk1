import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsEmail,
  IsUrl,
  IsObject,
  MaxLength,
  IsEnum,
} from 'class-validator';
import { VendorTier } from '@prisma/client';

export class UpdateVendorDto {
  @ApiPropertyOptional({ example: 'Artisan Oriental' })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  businessName?: string;

  @ApiPropertyOptional({ example: 'Authentic oriental crafts and products' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: 'https://example.com/logo.png' })
  @IsUrl()
  @IsOptional()
  logo?: string;

  @ApiPropertyOptional({ example: 'https://example.com/banner.png' })
  @IsUrl()
  @IsOptional()
  banner?: string;

  @ApiPropertyOptional({ example: 'Artisan' })
  @IsString()
  @IsOptional()
  businessType?: string;

  @ApiPropertyOptional({ example: 'https://artisan-oriental.com' })
  @IsUrl()
  @IsOptional()
  website?: string;

  @ApiPropertyOptional({ example: 'contact@artisan-oriental.com' })
  @IsEmail()
  @IsOptional()
  contactEmail?: string;

  @ApiPropertyOptional({ example: '+33123456789' })
  @IsString()
  @IsOptional()
  contactPhone?: string;

  @ApiPropertyOptional({
    example: { instagram: '@artisan_oriental', facebook: 'artisan.oriental' },
  })
  @IsObject()
  @IsOptional()
  socialMedia?: Record<string, any>;

  @ApiPropertyOptional({ enum: VendorTier, example: VendorTier.BRONZE })
  @IsEnum(VendorTier)
  @IsOptional()
  tier?: VendorTier;
}
