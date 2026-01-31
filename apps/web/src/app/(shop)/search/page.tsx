import { Suspense } from 'react';
import { SearchResults } from '@/components/search/SearchResults';
import { SearchFilters } from '@/components/search/SearchFilters';
import { SearchBar } from '@/components/products/SearchBar';
import type { Product } from '@ecommerce/shared';

interface SearchPageProps {
  searchParams: {
    q?: string;
    page?: string;
    limit?: string;
    categoryId?: string;
    minPrice?: string;
    maxPrice?: string;
    rating?: string;
    inStock?: string;
    isOnSale?: string;
    isFeatured?: string;
    sortBy?: string;
    sortOrder?: string;
    tags?: string;
  };
}

interface SearchResponse {
  success: boolean;
  data: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  facets?: {
    categories: Array<{ id: string; name: string; count: number }>;
    priceRanges: Array<{ min: number; max: number; count: number }>;
    tags: Array<{ name: string; count: number }>;
  };
  timestamp: string;
}

async function searchProducts(params: SearchPageProps['searchParams']): Promise<SearchResponse> {
  try {
    const queryParams = new URLSearchParams();
    
    if (params.q) queryParams.set('q', params.q);
    queryParams.set('page', params.page || '1');
    queryParams.set('limit', params.limit || '20');
    
    if (params.categoryId) queryParams.set('categoryId', params.categoryId);
    if (params.minPrice) queryParams.set('minPrice', params.minPrice);
    if (params.maxPrice) queryParams.set('maxPrice', params.maxPrice);
    if (params.rating) queryParams.set('rating', params.rating);
    if (params.inStock) queryParams.set('inStock', params.inStock);
    if (params.isOnSale) queryParams.set('isOnSale', params.isOnSale);
    if (params.isFeatured) queryParams.set('isFeatured', params.isFeatured);
    if (params.sortBy) queryParams.set('sortBy', params.sortBy);
    if (params.sortOrder) queryParams.set('sortOrder', params.sortOrder);
    if (params.tags) queryParams.set('tags', params.tags);

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
    const response = await fetch(
      `${apiUrl}/search/products?${queryParams.toString()}`,
      {
        next: { revalidate: 30 },
      }
    );

    if (!response.ok) {
      console.error('Search failed:', response.statusText);
      return {
        success: false,
        data: [],
        pagination: {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0,
        },
        timestamp: new Date().toISOString(),
      };
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Search error:', error);
    return {
      success: false,
      data: [],
      pagination: {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
      },
      timestamp: new Date().toISOString(),
    };
  }
}

async function getCategories() {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
    const response = await fetch(`${apiUrl}/categories?status=ACTIVE&limit=100`, {
      next: { revalidate: 3600 },
    });

    if (!response.ok) {
      return { success: false, data: [] };
    }

    return await response.json();
  } catch (error) {
    console.error('Failed to fetch categories:', error);
    return { success: false, data: [] };
  }
}

function SearchLoading() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {[...Array(8)].map((_, i) => (
        <div
          key={i}
          className="bg-white rounded-lg shadow-md overflow-hidden animate-pulse"
        >
          <div className="aspect-square bg-gray-300" />
          <div className="p-4 space-y-3">
            <div className="h-4 bg-gray-300 rounded w-3/4" />
            <div className="h-3 bg-gray-300 rounded w-full" />
            <div className="h-6 bg-gray-300 rounded w-20 mt-4" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const [searchResponse, categoriesResponse] = await Promise.all([
    searchProducts(searchParams),
    getCategories(),
  ]);

  const products = searchResponse.data || [];
  const pagination = searchResponse.pagination;
  const facets = searchResponse.facets;
  const categories = categoriesResponse.data || [];

  const hasQuery = !!searchParams.q;
  const hasFilters = Object.entries(searchParams).some(
    ([key, value]) => value && !['q', 'page', 'limit', 'sortBy', 'sortOrder'].includes(key)
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Search Header */}
      <div className="bg-white border-b sticky top-0 z-20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <SearchBar initialQuery={searchParams.q} placeholder="Search products..." />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Results Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {hasQuery ? (
              <>
                Search Results for <span className="text-blue-600">"{searchParams.q}"</span>
              </>
            ) : (
              'Search Products'
            )}
          </h1>
          {pagination && (
            <p className="text-gray-600">
              {pagination.total > 0
                ? `Found ${pagination.total} ${pagination.total === 1 ? 'product' : 'products'}`
                : 'No products found'}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Filters Sidebar */}
          <aside className="lg:col-span-1">
            <div className="sticky top-24">
              <SearchFilters
                categories={categories}
                facets={facets}
                currentFilters={searchParams}
              />
            </div>
          </aside>

          {/* Results */}
          <main className="lg:col-span-3">
            <Suspense fallback={<SearchLoading />}>
              <SearchResults
                products={products}
                pagination={pagination}
                searchParams={searchParams}
                hasQuery={hasQuery}
                hasFilters={hasFilters}
              />
            </Suspense>
          </main>
        </div>
      </div>
    </div>
  );
}

export async function generateMetadata({ searchParams }: SearchPageProps) {
  const query = searchParams.q || '';
  
  return {
    title: query ? `Search: ${query} - E-commerce` : 'Search Products - E-commerce',
    description: query
      ? `Search results for "${query}"`
      : 'Search for products in our marketplace',
  };
}
