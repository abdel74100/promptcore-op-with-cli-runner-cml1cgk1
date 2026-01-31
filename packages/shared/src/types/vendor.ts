/**
 * Vendor domain types
 */

import { VendorStatus, VendorVerificationStatus } from './common';

export interface VendorAddress {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  latitude?: number;
  longitude?: number;
}

export interface VendorBusinessInfo {
  legalName: string;
  tradeName: string;
  taxId: string;
  registrationNumber: string;
  businessType: 'INDIVIDUAL' | 'COMPANY' | 'PARTNERSHIP' | 'CORPORATION';
  website?: string;
  description?: string;
}

export interface VendorBankDetails {
  accountHolderName: string;
  accountNumber: string;
  bankName: string;
  bankCode?: string;
  swiftCode?: string;
  iban?: string;
  currency: string;
}

export interface VendorDocument {
  id: string;
  type: 'ID_CARD' | 'PASSPORT' | 'BUSINESS_LICENSE' | 'TAX_CERTIFICATE' | 'BANK_STATEMENT' | 'OTHER';
  fileName: string;
  fileUrl: string;
  uploadedAt: Date;
  verifiedAt?: Date;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
}

export interface VendorSettings {
  allowCustomOrders: boolean;
  autoAcceptOrders: boolean;
  minOrderAmount?: number;
  maxOrderAmount?: number;
  processingTime: number; // in hours
  returnPolicy?: string;
  shippingPolicy?: string;
  notificationsEnabled: boolean;
  emailNotifications: boolean;
  smsNotifications: boolean;
}

export interface VendorStats {
  totalProducts: number;
  activeProducts: number;
  totalOrders: number;
  completedOrders: number;
  canceledOrders: number;
  totalRevenue: number;
  averageRating: number;
  totalReviews: number;
  responseTime: number; // in minutes
  fulfillmentRate: number; // percentage
}

export interface Vendor {
  id: string;
  userId: string;
  storeName: string;
  storeSlug: string;
  logoUrl?: string;
  bannerUrl?: string;
  status: VendorStatus;
  verificationStatus: VendorVerificationStatus;
  businessInfo: VendorBusinessInfo;
  address: VendorAddress;
  contactEmail: string;
  contactPhone: string;
  bankDetails?: VendorBankDetails;
  documents: VendorDocument[];
  settings: VendorSettings;
  stats?: VendorStats;
  commissionRate: number; // percentage
  subscriptionPlan?: string;
  subscriptionExpiresAt?: Date;
  verifiedAt?: Date;
  approvedAt?: Date;
  rejectedAt?: Date;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateVendorInput {
  userId: string;
  storeName: string;
  storeSlug: string;
  businessInfo: VendorBusinessInfo;
  address: VendorAddress;
  contactEmail: string;
  contactPhone: string;
  logoUrl?: string;
  bannerUrl?: string;
}

export interface UpdateVendorInput {
  storeName?: string;
  storeSlug?: string;
  logoUrl?: string;
  bannerUrl?: string;
  businessInfo?: Partial<VendorBusinessInfo>;
  address?: Partial<VendorAddress>;
  contactEmail?: string;
  contactPhone?: string;
  settings?: Partial<VendorSettings>;
}

export interface VendorFilterParams {
  status?: VendorStatus;
  verificationStatus?: VendorVerificationStatus;
  search?: string;
  city?: string;
  state?: string;
  country?: string;
  minRating?: number;
  businessType?: string;
}

export interface VendorAnalytics {
  period: 'day' | 'week' | 'month' | 'year';
  revenue: number;
  orders: number;
  newCustomers: number;
  topProducts: Array<{
    productId: string;
    productName: string;
    sales: number;
    revenue: number;
  }>;
  conversionRate: number;
  averageOrderValue: number;
}
