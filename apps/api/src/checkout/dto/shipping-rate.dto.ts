import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsNotEmpty, IsOptional } from 'class-validator';

export class SelectShippingRateDto {
  @ApiProperty({
    description: 'Shipping rate ID to apply',
    example: 'clxxx123456789',
  })
  @IsString()
  @IsNotEmpty()
  shippingRateId: string;

  @ApiProperty({
    description: 'Vendor ID for multi-vendor shipping',
    example: 'clxxx987654321',
  })
  @IsString()
  @IsNotEmpty()
  vendorId: string;
}

export class ShippingRateResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  description?: string;

  @ApiProperty()
  carrier?: string;

  @ApiProperty()
  rate: number;

  @ApiProperty()
  estimatedDays?: number;

  @ApiProperty()
  zone?: string;
}

export class VendorShippingOptionsDto {
  @ApiProperty()
  vendorId: string;

  @ApiProperty()
  vendorName: string;

  @ApiProperty({ type: [ShippingRateResponseDto] })
  availableRates: ShippingRateResponseDto[];

  @ApiProperty({ type: ShippingRateResponseDto, required: false })
  selectedRate?: ShippingRateResponseDto;
}
