'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface PriceRange {
  min: string;
  max: string;
}

interface Filters {
  inStock: boolean;
  isOnSale: boolean;
  isFeatured: boolean;
}

interface AdvancedFiltersProps {
  categories?: Category[];
  priceRange?: { min: number; max: number };
  availableTags?: string[];
  showMobileFilters?: boolean;
  onCloseMobile?: () => void;
}

export function AdvancedFilters({
  categories = [],
  priceRange = { min: 0, max: 10000 },
  availableTags = [],
  showMobileFilters = false,
  onCloseMobile,
}: AdvancedFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [localPriceRange, setLocalPriceRange] = useState<PriceRange>({
    min: searchParams.get('minPrice') || '',
    max: searchParams.get('maxPrice') || '',
  });

  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get('categoryId') || ''
  );

  const [selectedTags, setSelectedTags] = useState<string[]>(
    searchParams.get('tags')?.split(',').filter(Boolean) || []
  );

  const [filters, setFilters] = useState<Filters>({
    inStock: searchParams.get('inStock') === 'true',
    isOnSale: searchParams.get('isOnSale') === 'true',
    isFeatured: searchParams.get('isFeatured') === 'true',
  });

  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'createdAt');
  const [sortOrder, setSortOrder] = useState(searchParams.get('sortOrder') || 'desc');

  const buildUrlWithFilters = () => {
    const params = new URLSearchParams(searchParams.toString());

    if (selectedCategory) {
      params.set('categoryId', selectedCategory);
    } else {
      params.delete('categoryId');
    }

    if (localPriceRange.min && parseFloat(localPriceRange.min) > 0) {
      params.set('minPrice', localPriceRange.min);
    } else {
      params.delete('minPrice');
    }

    if (localPriceRange.max && parseFloat(localPriceRange.max) < priceRange.max) {
      params.set('maxPrice', localPriceRange.max);
    } else {
      params.delete('maxPrice');
    }

    if (selectedTags.length > 0) {
      params.set('tags', selectedTags.join(','));
    } else {
      params.delete('tags');
    }

    if (filters.inStock) {
      params.set('inStock', 'true');
    } else {
      params.delete('inStock');
    }

    if (filters.isOnSale) {
      params.set('isOnSale', 'true');
    } else {
      params.delete('isOnSale');
    }

    if (filters.isFeatured) {
      params.set('isFeatured', 'true');
    } else {
      params.delete('isFeatured');
    }

    if (sortBy !== 'createdAt' || sortOrder !== 'desc') {
      params.set('sortBy', sortBy);
      params.set('sortOrder', sortOrder);
    } else {
      params.delete('sortBy');
      params.delete('sortOrder');
    }

    params.set('page', '1');

    return params.toString();
  };

  const handleApplyFilters = () => {
    const queryString = buildUrlWithFilters();
    router.push(`?${queryString}`);
    onCloseMobile?.();
  };

  const handleResetFilters = () => {
    setLocalPriceRange({ min: '', max: '' });
    setSelectedCategory('');
    setSelectedTags([]);
    setFilters({
      inStock: false,
      isOnSale: false,
      isFeatured: false,
    });
    setSortBy('createdAt');
    setSortOrder('desc');

    const params = new URLSearchParams();
    const search = searchParams.get('search');
    if (search) {
      params.set('search', search);
    }

    router.push(`?${params.toString()}`);
    onCloseMobile?.();
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const activeFiltersCount = [
    selectedCategory,
    localPriceRange.min,
    localPriceRange.max,
    ...selectedTags,
    filters.inStock && 'inStock',
    filters.isOnSale && 'isOnSale',
    filters.isFeatured && 'isFeatured',
  ].filter(Boolean).length;

  const filterContent = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold text-gray-900">Filters</h2>
          {activeFiltersCount > 0 && (
            <span className="bg-blue-600 text-white text-xs font-semibold px-2 py-1 rounded-full">
              {activeFiltersCount}
            </span>
          )}
        </div>
        <button
          onClick={handleResetFilters}
          className="text-sm text-blue-600 hover:text-blue-700 font-medium"
        >
          Reset All
        </button>
      </div>

      {/* Sort Options */}
      <div>
        <h3 className="text-sm font-medium text-gray-900 mb-3">Sort By</h3>
        <select
          value={`${sortBy}-${sortOrder}`}
          onChange={(e) => {
            const [newSortBy, newSortOrder] = e.target.value.split('-');
            setSortBy(newSortBy);
            setSortOrder(newSortOrder);
          }}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="createdAt-desc">Newest First</option>
          <option value="createdAt-asc">Oldest First</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
          <option value="name-asc">Name: A to Z</option>
          <option value="name-desc">Name: Z to A</option>
          <option value="rating-desc">Highest Rated</option>
          <option value="salesCount-desc">Best Selling</option>
        </select>
      </div>

      {/* Category Filter */}
      {categories.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-900 mb-3">Category</h3>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Price Range */}
      <div>
        <h3 className="text-sm font-medium text-gray-900 mb-3">Price Range</h3>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-gray-600 mb-1 block">Min Price ($)</label>
            <input
              type="number"
              value={localPriceRange.min}
              onChange={(e) =>
                setLocalPriceRange({ ...localPriceRange, min: e.target.value })
              }
              placeholder={`${priceRange.min}`}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              min="0"
              step="0.01"
            />
          </div>
          <div>
            <label className="text-xs text-gray-600 mb-1 block">Max Price ($)</label>
            <input
              type="number"
              value={localPriceRange.max}
              onChange={(e) =>
                setLocalPriceRange({ ...localPriceRange, max: e.target.value })
              }
              placeholder={`${priceRange.max}`}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              min="0"
              step="0.01"
            />
          </div>
        </div>
      </div>

      {/* Tags */}
      {availableTags.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-900 mb-3">Tags</h3>
          <div className="flex flex-wrap gap-2">
            {availableTags.map((tag) => (
              <button
                key={tag}
                onClick={() => toggleTag(tag)}
                className={`px-3 py-1 text-sm rounded-full transition-colors ${
                  selectedTags.includes(tag)
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Status Filters */}
      <div>
        <h3 className="text-sm font-medium text-gray-900 mb-3">Availability & Features</h3>
        <div className="space-y-2">
          <label className="flex items-center space-x-2 cursor-pointer group">
            <input
              type="checkbox"
              checked={filters.inStock}
              onChange={(e) => setFilters({ ...filters, inStock: e.target.checked })}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700 group-hover:text-gray-900">
              In Stock Only
            </span>
          </label>
          <label className="flex items-center space-x-2 cursor-pointer group">
            <input
              type="checkbox"
              checked={filters.isOnSale}
              onChange={(e) => setFilters({ ...filters, isOnSale: e.target.checked })}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700 group-hover:text-gray-900">
              On Sale
            </span>
          </label>
          <label className="flex items-center space-x-2 cursor-pointer group">
            <input
              type="checkbox"
              checked={filters.isFeatured}
              onChange={(e) =>
                setFilters({ ...filters, isFeatured: e.target.checked })
              }
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700 group-hover:text-gray-900">
              Featured Products
            </span>
          </label>
        </div>
      </div>

      {/* Apply Button */}
      <button
        onClick={handleApplyFilters}
        className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-sm"
      >
        Apply Filters
      </button>
    </div>
  );

  if (showMobileFilters) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 lg:hidden">
        <div className="absolute right-0 top-0 h-full w-80 bg-white shadow-xl overflow-y-auto">
          <div className="sticky top-0 bg-white border-b px-4 py-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Filters</h2>
            <button
              onClick={onCloseMobile}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
          <div className="p-4">{filterContent}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6 sticky top-24">
      {filterContent}
    </div>
  );
}
