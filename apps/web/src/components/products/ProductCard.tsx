'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Product } from '@ecommerce/shared';
import { useState } from 'react';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const [imageError, setImageError] = useState(false);
  const hasDiscount = product.compareAtPrice && product.compareAtPrice > product.price;
  const discountPercent = hasDiscount
    ? Math.round(((product.compareAtPrice! - product.price) / product.compareAtPrice!) * 100)
    : 0;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group block bg-white rounded-lg shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-200"
    >
      <div className="relative aspect-square bg-gray-100 overflow-hidden">
        {product.images && product.images.length > 0 && !imageError ? (
          <img
            src={product.images[0]}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            <svg className="w-20 h-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>
        )}

        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-2">
          {product.isFeatured && (
            <span className="bg-purple-600 text-white text-xs font-semibold px-2 py-1 rounded">
              Featured
            </span>
          )}
          {product.isOnSale && hasDiscount && (
            <span className="bg-red-600 text-white text-xs font-semibold px-2 py-1 rounded">
              -{discountPercent}%
            </span>
          )}
          {product.stock === 0 && (
            <span className="bg-gray-800 text-white text-xs font-semibold px-2 py-1 rounded">
              Out of Stock
            </span>
          )}
        </div>

        {/* Rating */}
        {product.rating > 0 && (
          <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm rounded-full px-2 py-1 flex items-center gap-1">
            <svg className="w-4 h-4 text-yellow-400 fill-current" viewBox="0 0 20 20">
              <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
            </svg>
            <span className="text-sm font-semibold text-gray-900">{product.rating.toFixed(1)}</span>
          </div>
        )}
      </div>

      <div className="p-4 space-y-3">
        {/* Vendor Name */}
        {product.vendor && (
          <p className="text-xs text-gray-500 uppercase tracking-wide">
            {product.vendor.displayName || product.vendor.businessName}
          </p>
        )}

        {/* Product Name */}
        <h3 className="font-semibold text-lg text-gray-900 line-clamp-2 group-hover:text-blue-600 transition-colors min-h-[3.5rem]">
          {product.name}
        </h3>

        {/* Short Description */}
        {product.shortDescription && (
          <p className="text-sm text-gray-600 line-clamp-2">{product.shortDescription}</p>
        )}

        {/* Price Section */}
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-bold text-blue-600">
              ${product.price.toFixed(2)}
            </span>
            {hasDiscount && (
              <span className="text-sm text-gray-400 line-through">
                ${product.compareAtPrice!.toFixed(2)}
              </span>
            )}
          </div>
          
          {product.stock > 0 ? (
            <span className="text-xs text-green-600 font-medium">
              {product.stock <= 10 ? `Only ${product.stock} left` : 'In Stock'}
            </span>
          ) : (
            <span className="text-xs text-red-600 font-medium">Out of Stock</span>
          )}
        </div>

        {/* Category & Tags */}
        {product.category && (
          <div className="pt-2 border-t border-gray-100">
            <span className="inline-block text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
              {product.category.name}
            </span>
          </div>
        )}

        {/* Reviews Count */}
        {product.reviewCount > 0 && (
          <p className="text-xs text-gray-500">
            {product.reviewCount} {product.reviewCount === 1 ? 'review' : 'reviews'}
          </p>
        )}
      </div>
    </Link>
  );
}
