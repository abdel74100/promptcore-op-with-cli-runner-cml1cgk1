import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsOptional,
  ValidateIf,
  IsNotEmpty,
} from 'class-validator';

/**
 * DTO for managing product private sale settings
 */
export class UpdatePrivateSaleDto {
  @ApiProperty({
    description: 'Enable or disable private sale for this product',
    example: true,
  })
  @IsBoolean()
  @IsNotEmpty({ message: 'Private sale status is required' })
  isPrivateSale: boolean;

  @ApiPropertyOptional({
    description: 'Private sale start date (ISO 8601 format)',
    example: '2024-12-01T00:00:00.000Z',
  })
  @ValidateIf((o) => o.isPrivateSale === true)
  @IsDateString({}, { message: 'Private sale start must be a valid ISO 8601 date' })
  @IsNotEmpty({ message: 'Private sale start date is required when private sale is enabled' })
  privateSaleStart?: string;

  @ApiPropertyOptional({
    description: 'Private sale end date (ISO 8601 format)',
    example: '2024-12-31T23:59:59.999Z',
  })
  @ValidateIf((o) => o.isPrivateSale === true)
  @IsDateString({}, { message: 'Private sale end must be a valid ISO 8601 date' })
  @IsNotEmpty({ message: 'Private sale end date is required when private sale is enabled' })
  privateSaleEnd?: string;
}
