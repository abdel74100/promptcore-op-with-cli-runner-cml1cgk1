/**
 * Generic search result interface
 */
export interface SearchResult<T> {
  hits: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  processingTimeMs: number;
  query: string;
}

/**
 * Product-specific search hit with highlighting
 */
export interface ProductSearchHit {
  id: string;
  vendorId: string;
  categoryId: string | null;
  name: string;
  slug: string;
  description: string;
  shortDescription: string | null;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  costPrice: number | null;
  stock: number;
  status: string;
  images: any[];
  tags: string[];
  isFeatured: boolean;
  isOnSale: boolean;
  rating: number;
  reviewCount: number;
  salesCount: number;
  createdAt: number;
  updatedAt: number;
  
  // Populated relations
  vendor?: {
    id: string;
    businessName: string;
    slug: string;
    rating: number;
  };
  category?: {
    id: string;
    name: string;
    slug: string;
  };
  
  // Highlighting
  _formatted?: Partial<ProductSearchHit>;
}

/**
 * Search filter options
 */
export interface SearchFilters {
  categoryId?: string | string[];
  vendorId?: string | string[];
  status?: string | string[];
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  isFeatured?: boolean;
  isOnSale?: boolean;
  inStock?: boolean;
  tags?: string | string[];
}

/**
 * Search sort options
 */
export interface SearchSort {
  field: string;
  order: 'asc' | 'desc';
}

/**
 * Search options
 */
export interface SearchOptions {
  query?: string;
  filters?: SearchFilters;
  sort?: SearchSort[];
  page?: number;
  limit?: number;
  attributesToRetrieve?: string[];
  attributesToHighlight?: string[];
  attributesToCrop?: string[];
  cropLength?: number;
  highlightPreTag?: string;
  highlightPostTag?: string;
}
