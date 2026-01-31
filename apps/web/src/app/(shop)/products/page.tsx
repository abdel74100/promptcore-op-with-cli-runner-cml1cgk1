import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { ProductGrid } from '@/components/products/ProductGrid';
import { ProductFilters } from '@/components/products/ProductFilters';
import { SearchBar } from '@/components/products/SearchBar';
import type { Product, PaginatedResponse } from '@ecommerce/shared';

interface ProductsPageProps {
  searchParams: {
    page?: string;
    limit?: string;
    search?: string;
    category?: string;
    categoryId?: string;
    minPrice?: string;
    maxPrice?: string;
    tags?: string;
    inStock?: string;
    isFeatured?: string;
    isOnSale?: string;
    sortBy?: string;
    sortOrder?: string;
  };
}

async function getProducts(
  params: ProductsPageProps['searchParams']
): Promise<PaginatedResponse<Product>> {
  try {
    const queryParams = new URLSearchParams();
    
    queryParams.set('page', params.page || '1');
    queryParams.set('limit', params.limit || '12');
    
    if (params.search) queryParams.set('search', params.search);
    if (params.categoryId) queryParams.set('categoryId', params.categoryId);
    if (params.minPrice) queryParams.set('minPrice', params.minPrice);
    if (params.maxPrice) queryParams.set('maxPrice', params.maxPrice);
    if (params.tags) queryParams.set('tags', params.tags);
    if (params.inStock) queryParams.set('inStock', params.inStock);
    if (params.isFeatured) queryParams.set('isFeatured', params.isFeatured);
    if (params.isOnSale) queryParams.set('isOnSale', params.isOnSale);
    if (params.sortBy) queryParams.set('sortBy', params.sortBy);
    if (params.sortOrder) queryParams.set('sortOrder', params.sortOrder);

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
    const response = await fetch(`${apiUrl}/products?${queryParams.toString()}`, {
      next: { revalidate: 60 },
    });

    if (!response.ok) {
      console.error('Failed to fetch products:', response.statusText);
      return {
        success: false,
        data: [],
        pagination: {
          page: 1,
          limit: 12,
          total: 0,
          totalPages: 0,
        },
        timestamp: new Date().toISOString(),
      };
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Failed to fetch products:', error);
    return {
      success: false,
      data: [],
      pagination: {
        page: 1,
        limit: 12,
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

function ProductsLoading() {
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
            <div className="h-3 bg-gray-300 rounded w-2/3" />
            <div className="flex justify-between items-center mt-4">
              <div className="h-6 bg-gray-300 rounded w-20" />
              <div className="h-8 bg-gray-300 rounded w-24" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function Pagination({
  pagination,
  searchParams,
}: {
  pagination: any;
  searchParams: ProductsPageProps['searchParams'];
}) {
  if (!pagination || pagination.totalPages <= 1) {
    return null;
  }

  const buildUrl = (page: number) => {
    const params = new URLSearchParams();
    params.set('page', page.toString());
    
    Object.entries(searchParams).forEach(([key, value]) => {
      if (key !== 'page' && value) {
        params.set(key, value);
      }
    });

    return `/products?${params.toString()}`;
  };

  const pages = [];
  const maxVisiblePages = 5;
  let startPage = Math.max(1, pagination.page - Math.floor(maxVisiblePages / 2));
  let endPage = Math.min(pagination.totalPages, startPage + maxVisiblePages - 1);

  if (endPage - startPage < maxVisiblePages - 1) {
    startPage = Math.max(1, endPage - maxVisiblePages + 1);
  }

  for (let i = startPage; i <= endPage; i++) {
    pages.push(i);
  }

  return (
    <div className="flex items-center justify-center gap-2 mt-8">
      {pagination.page > 1 && (
        <a
          href={buildUrl(pagination.page - 1)}
          className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Previous
        </a>
      )}

      {startPage > 1 && (
        <>
          <a
            href={buildUrl(1)}
            className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            1
          </a>
          {startPage > 2 && (
            <span className="px-2 text-gray-500">...</span>
          )}
        </>
      )}

      {pages.map((page) => (
        <a
          key={page}
          href={buildUrl(page)}
          className={`px-4 py-2 rounded-lg transition-colors ${
            page === pagination.page
              ? 'bg-blue-600 text-white'
              : 'bg-white border border-gray-300 hover:bg-gray-50'
          }`}
        >
          {page}
        </a>
      ))}

      {endPage < pagination.totalPages && (
        <>
          {endPage < pagination.totalPages - 1 && (
            <span className="px-2 text-gray-500">...</span>
          )}
          <a
            href={buildUrl(pagination.totalPages)}
            className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            {pagination.totalPages}
          </a>
        </>
      )}

      {pagination.page < pagination.totalPages && (
        <a
          href={buildUrl(pagination.page + 1)}
          className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Next
        </a>
      )}
    </div>
  );
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const [productsResponse, categoriesResponse] = await Promise.all([
    getProducts(searchParams),
    getCategories(),
  ]);

  const products = productsResponse.data || [];
  const pagination = productsResponse.pagination;
  const categories = categoriesResponse.data || [];

  const activeFiltersCount = Object.entries(searchParams).filter(
    ([key, value]) => 
      value && 
      !['page', 'limit', 'sortBy', 'sortOrder'].includes(key)
  ).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <SearchBar initialQuery={searchParams.search} />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {searchParams.search ? `Search Results for "${searchParams.search}"` : 'All Products'}
            </h1>
            {pagination && (
              <p className="text-gray-600">
                Showing {((pagination.page - 1) * pagination.limit) + 1} - {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} products
              </p>
            )}
          </div>

          <div className="flex items-center gap-4">
            <select
              name="sortBy"
              defaultValue={searchParams.sortBy || 'createdAt'}
              onChange={(e) => {
                const params = new URLSearchParams(window.location.search);
                params.set('sortBy', e.target.value);
                window.location.search = params.toString();
              }}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="createdAt">Newest</option>
              <option value="name">Name</option>
              <option value="price">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="salesCount">Best Selling</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          <aside className="lg:w-64 flex-shrink-0">
            <div className="bg-white rounded-lg shadow-sm p-6 sticky top-24">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-lg">Filters</h2>
                {activeFiltersCount > 0 && (
                  <a
                    href="/products"
                    className="text-sm text-blue-600 hover:text-blue-700"
                  >
                    Clear all ({activeFiltersCount})
                  </a>
                )}
              </div>
              <ProductFilters
                categories={categories}
                currentFilters={searchParams}
              />
            </div>
          </aside>

          <main className="flex-1">
            {products.length === 0 ? (
              <div className="bg-white rounded-lg shadow-sm p-12 text-center">
                <svg
                  className="mx-auto h-12 w-12 text-gray-400 mb-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No products found
                </h3>
                <p className="text-gray-600 mb-4">
                  Try adjusting your search or filters to find what you're looking for.
                </p>
                <a
                  href="/products"
                  className="inline-block px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  View all products
                </a>
              </div>
            ) : (
              <>
                <Suspense fallback={<ProductsLoading />}>
                  <ProductGrid products={products} />
                </Suspense>

                <Pagination
                  pagination={pagination}
                  searchParams={searchParams}
                />
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
