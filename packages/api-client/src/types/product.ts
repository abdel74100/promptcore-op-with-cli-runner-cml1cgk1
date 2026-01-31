/**
 * Product-related types
 */

export enum ProductStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  OUT_OF_STOCK = 'OUT_OF_STOCK',
  ARCHIVED = 'ARCHIVED',
}

export enum Status {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

export interface Product {
  id: string;
  vendorId: string;
  categoryId?: string;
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
  images: string[];
  tags: string[];
  attributes?: any;
  weight?: number;
  dimensions?: any;
  isFeatured: boolean;
  isOnSale: boolean;
  saleStartsAt?: string;
  saleEndsAt?: string;
  viewCount: number;
  salesCount: number;
  rating: number;
  reviewCount: number;
  metadata?: any;
  createdAt: string;
  updatedAt: string;
  category?: ProductCategory;
  vendor?: {
    id: string;
    businessName: string;
    displayName: string;
    slug: string;
    logo?: string;
  };
  variants?: ProductVariant[];
}

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  parentId?: string;
  image?: string;
  order: number;
  status: Status;
  metadata?: any;
  createdAt: string;
  updatedAt: string;
  parent?: ProductCategory;
  children?: ProductCategory[];
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  name: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  attributes: any;
  image?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductDto {
  vendorId?: string;
  categoryId?: string;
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
  status?: ProductStatus;
  images?: string[];
  tags?: string[];
  attributes?: any;
  weight?: number;
  dimensions?: any;
  isFeatured?: boolean;
  isOnSale?: boolean;
  saleStartsAt?: string;
  saleEndsAt?: string;
  metadata?: any;
}

export interface UpdateProductDto {
  categoryId?: string;
  name?: string;
  slug?: string;
  description?: string;
  shortDescription?: string;
  sku?: string;
  price?: number;
  compareAtPrice?: number;
  costPrice?: number;
  stock?: number;
  lowStockThreshold?: number;
  status?: ProductStatus;
  images?: string[];
  tags?: string[];
  attributes?: any;
  weight?: number;
  dimensions?: any;
  isFeatured?: boolean;
  isOnSale?: boolean;
  saleStartsAt?: string;
  saleEndsAt?: string;
  metadata?: any;
}

export interface QueryProductsDto {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  vendorId?: string;
  status?: ProductStatus;
  minPrice?: number;
  maxPrice?: number;
  tags?: string[];
  isFeatured?: boolean;
  isOnSale?: boolean;
  inStock?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface CreateCategoryDto {
  name: string;
  slug: string;
  description?: string;
  parentId?: string;
  image?: string;
  order?: number;
  status?: Status;
  metadata?: any;
}

export interface UpdateCategoryDto {
  name?: string;
  slug?: string;
  description?: string;
  parentId?: string;
  image?: string;
  order?: number;
  status?: Status;
  metadata?: any;
}
