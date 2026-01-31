/**
 * Vendor-related types
 */

export enum VendorStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  SUSPENDED = 'SUSPENDED',
  INACTIVE = 'INACTIVE',
}

export enum VendorTier {
  STANDARD = 'STANDARD',
  PREMIUM = 'PREMIUM',
  ENTERPRISE = 'ENTERPRISE',
}

export interface Vendor {
  id: string;
  userId: string;
  businessName: string;
  displayName: string;
  slug: string;
  description?: string;
  logo?: string;
  banner?: string;
  status: VendorStatus;
  tier: VendorTier;
  commissionRate: number;
  rating: number;
  totalSales: number;
  totalOrders: number;
  settings?: any;
  payoutInfo?: any;
  addresses?: any;
  isVerified: boolean;
  verifiedAt?: string;
  approvedAt?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  suspendedAt?: string;
  suspensionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateVendorDto {
  businessName: string;
  displayName: string;
  slug: string;
  description?: string;
  logo?: string;
  banner?: string;
  addresses?: any;
}

export interface UpdateVendorDto {
  businessName?: string;
  displayName?: string;
  description?: string;
  logo?: string;
  banner?: string;
  settings?: any;
  payoutInfo?: any;
  addresses?: any;
}

export interface QueryVendorsDto {
  page?: number;
  limit?: number;
  search?: string;
  status?: VendorStatus;
  tier?: VendorTier;
  isVerified?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
