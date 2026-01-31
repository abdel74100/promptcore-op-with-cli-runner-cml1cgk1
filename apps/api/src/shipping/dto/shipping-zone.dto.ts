import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsBoolean, IsArray, IsOptional, IsNumber, Min } from 'class-validator';

export class CreateShippingZoneDto {
  @ApiProperty({ description: 'Zone name', example: 'France Métropolitaine' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Zone code', example: 'FR-METRO' })
  @IsString()
  code: string;

  @ApiPropertyOptional({ description: 'Zone description' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'Countries included in this zone', type: [String], example: ['FR'] })
  @IsArray()
  @IsString({ each: true })
  countries: string[];

  @ApiPropertyOptional({ description: 'Postal code patterns (regex)', type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  postalCodePatterns?: string[];

  @ApiProperty({ description: 'Whether zone is active', default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Display order' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  order?: number;
}

export class UpdateShippingZoneDto {
  @ApiPropertyOptional({ description: 'Zone name' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ description: 'Zone description' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: 'Countries included in this zone', type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  countries?: string[];

  @ApiPropertyOptional({ description: 'Postal code patterns (regex)', type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  postalCodePatterns?: string[];

  @ApiPropertyOptional({ description: 'Whether zone is active' })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Display order' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  order?: number;
}

export class ShippingZoneResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  code: string;

  @ApiPropertyOptional()
  description?: string;

  @ApiProperty({ type: [String] })
  countries: string[];

  @ApiPropertyOptional({ type: [String] })
  postalCodePatterns?: string[];

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  order: number;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
