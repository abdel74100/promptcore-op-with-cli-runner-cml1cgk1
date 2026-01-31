import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AddressType } from '@prisma/client';

export class AddressResponseDto {
  @ApiProperty({
    description: 'Address ID',
    example: 'addr_123abc',
  })
  id: string;

  @ApiProperty({
    description: 'User ID',
    example: 'user_123abc',
  })
  userId: string;

  @ApiProperty({
    description: 'Address type',
    enum: AddressType,
    example: AddressType.BOTH,
  })
  type: AddressType;

  @ApiProperty({
    description: 'First name',
    example: 'John',
  })
  firstName: string;

  @ApiProperty({
    description: 'Last name',
    example: 'Doe',
  })
  lastName: string;

  @ApiPropertyOptional({
    description: 'Company name',
    example: 'Acme Corp',
  })
  company?: string;

  @ApiProperty({
    description: 'Address line 1',
    example: '123 Main Street',
  })
  addressLine1: string;

  @ApiPropertyOptional({
    description: 'Address line 2',
    example: 'Apartment 4B',
  })
  addressLine2?: string;

  @ApiProperty({
    description: 'City',
    example: 'Paris',
  })
  city: string;

  @ApiPropertyOptional({
    description: 'State or region',
    example: 'Île-de-France',
  })
  state?: string;

  @ApiProperty({
    description: 'Postal code',
    example: '75001',
  })
  postalCode: string;

  @ApiProperty({
    description: 'Country code',
    example: 'FR',
  })
  country: string;

  @ApiPropertyOptional({
    description: 'Phone number',
    example: '+33123456789',
  })
  phone?: string;

  @ApiProperty({
    description: 'Is default address',
    example: false,
  })
  isDefault: boolean;

  @ApiPropertyOptional({
    description: 'Additional metadata',
    example: { instructions: 'Ring twice' },
  })
  metadata?: Record<string, any>;

  @ApiProperty({
    description: 'Created at timestamp',
    example: '2024-01-15T10:30:00Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Updated at timestamp',
    example: '2024-01-15T10:30:00Z',
  })
  updatedAt: Date;
}
