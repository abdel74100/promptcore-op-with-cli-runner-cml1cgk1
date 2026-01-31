import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsEmail,
  IsOptional,
  MinLength,
  MaxLength,
  IsUrl,
  IsObject,
  Matches,
} from 'class-validator';

export class CreateVendorDto {
  @ApiProperty({
    description: 'Business name',
    example: 'Orient Artisans',
  })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  businessName: string;

  @ApiProperty({
    description: 'Business description',
    example: 'Traditional oriental crafts and art pieces',
  })
  @IsString()
  @IsOptional()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({
    description: 'Business type',
    example: 'Artisan',
  })
  @IsString()
  @IsOptional()
  businessType?: string;

  @ApiPropertyOptional({
    description: 'Business registration number (SIRET, etc.)',
    example: '12345678901234',
  })
  @IsString()
  @IsOptional()
  registrationNumber?: string;

  @ApiPropertyOptional({
    description: 'VAT number',
    example: 'FR12345678901',
  })
  @IsString()
  @IsOptional()
  vatNumber?: string;

  @ApiProperty({
    description: 'Contact email',
    example: 'contact@orientartisans.com',
  })
  @IsEmail()
  contactEmail: string;

  @ApiPropertyOptional({
    description: 'Contact phone',
    example: '+33123456789',
  })
  @IsString()
  @IsOptional()
  @Matches(/^\+?[1-9]\d{1,14}$/, {
    message: 'Phone must be a valid international format',
  })
  contactPhone?: string;

  @ApiPropertyOptional({
    description: 'Business website',
    example: 'https://orientartisans.com',
  })
  @IsUrl()
  @IsOptional()
  website?: string;

  @ApiPropertyOptional({
    description: 'Social media links',
    example: {
      instagram: '@orientartisans',
      facebook: 'OrientArtisans',
      twitter: '@orientcraft',
    },
  })
  @IsObject()
  @IsOptional()
  socialMedia?: Record<string, string>;
}
