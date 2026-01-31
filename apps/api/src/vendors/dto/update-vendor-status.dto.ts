import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { VendorStatus } from '@prisma/client';

export class UpdateVendorStatusDto {
  @ApiProperty({ enum: VendorStatus, description: 'New vendor status' })
  @IsEnum(VendorStatus)
  status: VendorStatus;

  @ApiPropertyOptional({ description: 'Reason for status change (required for rejection)' })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class ApproveVendorDto {
  @ApiPropertyOptional({ description: 'Comments for approval' })
  @IsOptional()
  @IsString()
  comments?: string;
}

export class RejectVendorDto {
  @ApiProperty({ description: 'Reason for rejection' })
  @IsString()
  reason: string;
}
