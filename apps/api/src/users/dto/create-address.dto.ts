import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsBoolean, IsOptional, MaxLength, MinLength, IsEnum } from 'class-validator';

export enum AddressType {
  BILLING = 'BILLING',
  SHIPPING = 'SHIPPING',
  BOTH = 'BOTH',
}

export class CreateAddressDto {
  @ApiProperty({
    description: 'Address type',
    enum: AddressType,
    example: AddressType.SHIPPING,
  })
  @IsEnum(AddressType)
  type: AddressType;

  @ApiProperty({
    description: 'First name',
    example: 'John',
  })
  @IsString()
  @MaxLength(100)
  firstName: string;

  @ApiProperty({
    description: 'Last name',
    example: 'Doe',
  })
  @IsString()
  @MaxLength(100)
  lastName: string;

  @ApiPropertyOptional({
    description: 'Company name',
    example: 'Acme Corp',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  company?: string;

  @ApiProperty({
    description: 'Street address',
    example: '123 Main Street',
  })
  @IsString()
  @MaxLength(255)
  street: string;

  @ApiPropertyOptional({
    description: 'Additional address line',
    example: 'Apartment 4B',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  street2?: string;

  @ApiProperty({
    description: 'City',
    example: 'Paris',
  })
  @IsString()
  @MaxLength(100)
  city: string;

  @ApiPropertyOptional({
    description: 'State or region',
    example: 'Île-de-France',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  state?: string;

  @ApiProperty({
    description: 'Postal code',
    example: '75001',
  })
  @IsString()
  @MinLength(2)
  @MaxLength(20)
  postalCode: string;

  @ApiProperty({
    description: 'Country',
    example: 'France',
  })
  @IsString()
  @MaxLength(100)
  country: string;

  @ApiPropertyOptional({
    description: 'Phone number',
    example: '+33123456789',
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiPropertyOptional({
    description: 'Set as default address',
    example: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
