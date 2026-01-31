import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { VendorStatus, VendorTier } from '@prisma/client';

export class VendorResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  userId: string;

  @ApiProperty()
  businessName: string;

  @ApiProperty()
  slug: string;

  @ApiPropertyOptional()
  description?: string;

  @ApiPropertyOptional()
  logo?: string;

  @ApiPropertyOptional()
  banner?: string;

  @ApiProperty({ enum: VendorStatus })
  status: VendorStatus;

  @ApiProperty({ enum: VendorTier })
  tier: VendorTier;

  @ApiPropertyOptional()
  businessType?: string;

  @ApiPropertyOptional()
  registrationNumber?: string;

  @ApiPropertyOptional()
  vatNumber?: string;

  @ApiPropertyOptional()
  website?: string;

  @ApiProperty()
  commissionRate: number;

  @ApiPropertyOptional()
  stripeAccountId?: string;

  @ApiProperty()
  payoutSchedule: string;

  @ApiProperty()
  contactEmail: string;

  @ApiPropertyOptional()
  contactPhone?: string;

  @ApiPropertyOptional()
  socialMedia?: any;

  @ApiProperty()
  rating: number;

  @ApiProperty()
  totalReviews: number;

  @ApiProperty()
  totalSales: number;

  @ApiProperty()
  totalRevenue: number;

  @ApiProperty()
  isVerified: boolean;

  @ApiPropertyOptional()
  verifiedAt?: Date;

  @ApiProperty()
  documentsSubmitted: boolean;

  @ApiProperty()
  complianceChecked: boolean;

  @ApiPropertyOptional()
  approvedAt?: Date;

  @ApiPropertyOptional()
  approvedBy?: string;

  @ApiPropertyOptional()
  rejectionReason?: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class VendorWithUserResponseDto extends VendorResponseDto {
  @ApiProperty()
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone?: string;
    avatar?: string;
  };
}

export class VendorDocumentResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  vendorId: string;

  @ApiProperty()
  type: string;

  @ApiProperty()
  fileName: string;

  @ApiProperty()
  fileUrl: string;

  @ApiProperty()
  fileSize: number;

  @ApiProperty()
  mimeType: string;

  @ApiProperty()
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

export class VendorBankAccountResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  vendorId: string;

  @ApiProperty()
  accountHolder: string;

  @ApiProperty()
  iban: string;

  @ApiPropertyOptional()
  bic?: string;

  @ApiProperty()
  bankName: string;

  @ApiProperty()
  isDefault: boolean;

  @ApiProperty()
  isVerified: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
