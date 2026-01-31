import { IsEnum, IsString, IsOptional, IsNumber, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { VendorStatus } from '@prisma/client';

export class ModerateVendorDto {
  @ApiPropertyOptional({
    description: 'Reason for rejection or suspension',
    example: 'Incomplete business documentation',
  })
  @IsString()
  @IsOptional()
  reason?: string;

  @ApiPropertyOptional({
    description: 'Additional notes for internal use',
    example: 'Contacted vendor via email for clarification',
  })
  @IsString()
  @IsOptional()
  notes?: string;
}

export class UpdateCommissionRateDto {
  @ApiProperty({
    description: 'Commission rate percentage (0-100)',
    example: 15.0,
    minimum: 0,
    maximum: 100,
  })
  @IsNumber()
  @Min(0)
  @Max(100)
  commissionRate: number;

  @ApiPropertyOptional({
    description: 'Reason for commission rate change',
    example: 'Upgraded to Gold tier',
  })
  @IsString()
  @IsOptional()
  reason?: string;
}
