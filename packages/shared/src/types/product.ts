/**
 * Product domain types
 */

import { ProductStatus, BaseEntity, Status } from './common';

export interface ProductCategory extends BaseEntity {
  name: string;
  slug: string;
  description?: string;
  parentId?: string;
  parent?: ProductCategory;
  children?: ProductCategory[];
  image?: string;
  order: number;
  status: Status;
  metadata?: Record<string, any>;
}

export interface ProductImage {
  id: string;
  url: string;
  alt?: string;
  order: number;
  isPrimary: boolean;
}

export interface ProductVariant {
  id: string;
  sku: string;
  name: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  attributes: Record<string, string>;
  isDefault: boolean;
  productId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Product extends BaseEntity {
  vendorId: string;
  name: string;
  slug: string;
  description: string;
  shortDescription?: string;
  sku: string;
  price: number;
  compareAtPrice?: number;
  costPrice?: number;
  stock: number;
  lowStockThreshold?: number;
  status: ProductStatus;
  categoryId?: string;
  category?: ProductCategory;
  images: ProductImage[];
  variants?: ProductVariant[];
  tags: string[];
  attributes?: Record<string, any>;
  weight?: number;
  dimensions?: {
    length?: number;
    width?: number;
    height?: number;
    unit?: 'cm' | 'in';
  };
  isFeatured: boolean;
  isOnSale: boolean;
  saleStartsAt?: string;
  saleEndsAt?: string;
  viewCount: number;
  salesCount: number;
  rating?: number;
  reviewCount: number;
  metadata?: Record<string, any>;
}

export interface ProductReview extends BaseEntity {
  productId: string;
  userId: string;
  rating: number;
  title?: string;
  comment?: string;
  isVerifiedPurchase: boolean;
  status: Status;
  helpfulCount: number;
  images?: string[];
  response?: {
    text: string;
    createdAt: string;
  };
}

export interface ProductCreateInput {
  vendorId: string;
  name: string;
  description: string;
  shortDescription?: string;
  sku: string;
  price: number;
  compareAtPrice?: number;
  costPrice?: number;
  stock: number;
  lowStockThreshold?: number;
  categoryId?: string;
  images: Omit<ProductImage, 'id'>[];
  tags?: string[];
  attributes?: Record<string, any>;
  weight?: number;
  dimensions?: Product['dimensions'];
  isFeatured?: boolean;
  isOnSale?: boolean;
  saleStartsAt?: string;
  saleEndsAt?: string;
}

export interface ProductUpdateInput extends Partial<ProductCreateInput> {
  status?: ProductStatus;
}

export interface ProductFilterParams {
  vendorId?: string;
  categoryId?: string;
  status?: ProductStatus;
  isFeatured?: boolean;
  isOnSale?: boolean;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  tags?: string[];
  search?: string;
}
