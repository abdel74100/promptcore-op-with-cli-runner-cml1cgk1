import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsEnum, IsNotEmpty, MaxLength } from 'class-validator';

export enum KYCDocumentType {
  ID_CARD = 'ID_CARD',
  PASSPORT = 'PASSPORT',
  BUSINESS_LICENSE = 'BUSINESS_LICENSE',
  TAX_CERTIFICATE = 'TAX_CERTIFICATE',
  PROOF_OF_ADDRESS = 'PROOF_OF_ADDRESS',
  VAT_CERTIFICATE = 'VAT_CERTIFICATE',
  BANK_STATEMENT = 'BANK_STATEMENT',
  OTHER = 'OTHER',
}

export enum KYCDocumentStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export class UploadDocumentDto {
  @ApiProperty({ enum: KYCDocumentType, description: 'Type of document' })
  @IsEnum(KYCDocumentType)
  @IsNotEmpty()
  type: KYCDocumentType;

  @ApiProperty({ description: 'Document file name' })
  @IsString()
  @IsNotEmpty()
  fileName: string;

  @ApiProperty({ description: 'Document file URL' })
  @IsString()
  @IsNotEmpty()
  fileUrl: string;

  @ApiProperty({ description: 'File size in bytes' })
  @IsNotEmpty()
  fileSize: number;

  @ApiProperty({ description: 'MIME type of the file' })
  @IsString()
  @IsNotEmpty()
  mimeType: string;
}

export class ReviewDocumentDto {
  @ApiProperty({ enum: KYCDocumentStatus, description: 'Document review status' })
  @IsEnum(KYCDocumentStatus)
  @IsNotEmpty()
  status: KYCDocumentStatus;

  @ApiPropertyOptional({ description: 'Rejection reason if status is rejected' })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  rejectionReason?: string;
}

export class UpdateKYCStatusDto {
  @ApiProperty({ description: 'Mark documents as submitted' })
  @IsNotEmpty()
  documentsSubmitted: boolean;

  @ApiPropertyOptional({ description: 'Mark compliance as checked' })
  @IsOptional()
  complianceChecked?: boolean;
}

export class VendorDocumentResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  vendorId: string;

  @ApiProperty({ enum: KYCDocumentType })
  type: string;

  @ApiProperty()
  fileName: string;

  @ApiProperty()
  fileUrl: string;

  @ApiProperty()
  fileSize: number;

  @ApiProperty()
  mimeType: string;

  @ApiProperty({ enum: KYCDocumentStatus })
  status: string;

  @ApiPropertyOptional()
  verifiedBy?: string;

  @ApiPropertyOptional()
  verifiedAt?: Date;

  @ApiPropertyOptional()
  rejectionReason?: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
