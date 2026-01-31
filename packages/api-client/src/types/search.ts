/**
 * Search-related types
 */

export interface SearchFilters {
  categoryId?: string;
  vendorId?: string;
  minPrice?: number;
  maxPrice?: number;
  tags?: string[];
  inStock?: boolean;
  isFeatured?: boolean;
  isOnSale?: boolean;
}

export interface SearchParams {
  q: string;
  page?: number;
  limit?: number;
  filters?: SearchFilters;
  sort?: string;
}

export interface SearchResult<T = any> {
  hits: T[];
  query: string;
  processingTimeMs: number;
  hitsPerPage: number;
  page: number;
  totalPages: number;
  totalHits: number;
  facetDistribution?: Record<string, Record<string, number>>;
}

export interface ProductSearchResult {
  id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription?: string;
  price: number;
  compareAtPrice?: number;
  images: string[];
  rating: number;
  reviewCount: number;
  vendorId: string;
  vendorName: string;
  categoryId?: string;
  categoryName?: string;
  tags: string[];
  isFeatured: boolean;
  isOnSale: boolean;
  stock: number;
}
