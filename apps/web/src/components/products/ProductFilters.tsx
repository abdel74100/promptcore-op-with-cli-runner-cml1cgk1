'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

interface ProductFiltersProps {
  categories?: Array<{ id: string; name: string; }>;
  minPrice?: number;
  maxPrice?: number;
}

export function ProductFilters({ categories, minPrice = 0, maxPrice = 1000 }: ProductFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [priceRange, setPriceRange] = useState({
    min: searchParams.get('minPrice') || minPrice.toString(),
    max: searchParams.get('maxPrice') || maxPrice.toString(),
  });
  
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get('categoryId') || ''
  );

  const [filters, setFilters] = useState({
    inStock: searchParams.get('inStock') === 'true',
    isOnSale: searchParams.get('isOnSale') === 'true',
    isFeatured: searchParams.get('isFeatured') === 'true',
  });

  const handleApplyFilters = () => {
    const params = new URLSearchParams(searchParams.toString());
    
    if (selectedCategory) {
      params.set('categoryId', selectedCategory);
    } else {
      params.delete('categoryId');
    }
    
    if (priceRange.min && parseInt(priceRange.min) > 0) {
      params.set('minPrice', priceRange.min);
    } else {
      params.delete('minPrice');
    }
    
    if (priceRange.max && parseInt(priceRange.max) < maxPrice) {
      params.set('maxPrice', priceRange.max);
    } else {
      params.delete('maxPrice');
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

    params.set('page', '1');
    
    router.push(`/products?${params.toString()}`);
  };

  const handleResetFilters = () => {
    setPriceRange({ min: minPrice.toString(), max: maxPrice.toString() });
    setSelectedCategory('');
    setFilters({
      inStock: false,
      isOnSale: false,
      isFeatured: false,
    });
    router.push('/products');
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Filters</h2>
        <button
          onClick={handleResetFilters}
          className="text-sm text-blue-600 hover:text-blue-700"
        >
          Reset
        </button>
      </div>

      {/* Category Filter */}
      {categories && categories.length > 0 && (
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
            <label className="text-xs text-gray-600">Min Price</label>
            <input
              type="number"
              value={priceRange.min}
              onChange={(e) => setPriceRange({ ...priceRange, min: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              min="0"
            />
          </div>
          <div>
            <label className="text-xs text-gray-600">Max Price</label>
            <input
              type="number"
              value={priceRange.max}
              onChange={(e) => setPriceRange({ ...priceRange, max: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              min="0"
            />
          </div>
        </div>
      </div>

      {/* Status Filters */}
      <div>
        <h3 className="text-sm font-medium text-gray-900 mb-3">Status</h3>
        <div className="space-y-2">
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.inStock}
              onChange={(e) => setFilters({ ...filters, inStock: e.target.checked })}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700">In Stock</span>
          </label>
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.isOnSale}
              onChange={(e) => setFilters({ ...filters, isOnSale: e.target.checked })}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700">On Sale</span>
          </label>
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.isFeatured}
              onChange={(e) => setFilters({ ...filters, isFeatured: e.target.checked })}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700">Featured</span>
          </label>
        </div>
      </div>

      {/* Apply Button */}
      <button
        onClick={handleApplyFilters}
        className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium"
      >
        Apply Filters
      </button>
    </div>
  );
}
