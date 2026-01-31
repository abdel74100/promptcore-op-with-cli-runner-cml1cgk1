'use client';

import { useState } from 'react';
import { Product } from '@ecommerce/shared';
import { api } from '@/lib/api';

interface ProductDetailsProps {
  product: Product;
}

export function ProductDetails({ product }: ProductDetailsProps) {
  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState(
    product.variants?.[0]?.id || null
  );
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [addToCartMessage, setAddToCartMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const currentPrice = selectedVariant
    ? product.variants?.find((v) => v.id === selectedVariant)?.price || product.price
    : product.price;

  const currentComparePrice = selectedVariant
    ? product.variants?.find((v) => v.id === selectedVariant)?.compareAtPrice ||
      product.compareAtPrice
    : product.compareAtPrice;

  const currentStock = selectedVariant
    ? product.variants?.find((v) => v.id === selectedVariant)?.stock || product.stock
    : product.stock;

  const isOutOfStock = currentStock === 0;
  const isLowStock = currentStock > 0 && currentStock <= (product.lowStockThreshold || 10);

  const handleQuantityChange = (delta: number) => {
    const newQuantity = quantity + delta;
    if (newQuantity >= 1 && newQuantity <= currentStock) {
      setQuantity(newQuantity);
    }
  };

  const handleAddToCart = async () => {
    setIsAddingToCart(true);
    setAddToCartMessage(null);

    try {
      await api.post('/cart/items', {
        productId: product.id,
        variantId: selectedVariant,
        quantity,
      });

      setAddToCartMessage({
        type: 'success',
        text: 'Product added to cart successfully!',
      });

      setTimeout(() => setAddToCartMessage(null), 3000);
    } catch (error: any) {
      setAddToCartMessage({
        type: 'error',
        text: error.message || 'Failed to add product to cart',
      });
    } finally {
      setIsAddingToCart(false);
    }
  };

  const discountPercentage = currentComparePrice
    ? Math.round(((currentComparePrice - currentPrice) / currentComparePrice) * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Product Title and Price */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{product.name}</h1>

        {product.vendor && (
          <p className="text-sm text-gray-600 mb-4">
            Sold by{' '}
            <a
              href={`/vendors/${product.vendor.slug}`}
              className="text-blue-600 hover:underline"
            >
              {product.vendor.displayName || product.vendor.businessName}
            </a>
          </p>
        )}

        <div className="flex items-baseline gap-3 mb-2">
          <span className="text-3xl font-bold text-gray-900">
            ${currentPrice.toFixed(2)}
          </span>
          {currentComparePrice && currentComparePrice > currentPrice && (
            <>
              <span className="text-xl text-gray-500 line-through">
                ${currentComparePrice.toFixed(2)}
              </span>
              <span className="px-2 py-1 bg-red-100 text-red-800 text-sm font-semibold rounded">
                {discountPercentage}% OFF
              </span>
            </>
          )}
        </div>

        {/* Rating */}
        {product.reviewCount > 0 && (
          <div className="flex items-center gap-2">
            <div className="flex items-center">
              {[...Array(5)].map((_, i) => (
                <svg
                  key={i}
                  className={`w-5 h-5 ${
                    i < Math.floor(product.rating)
                      ? 'text-yellow-400'
                      : 'text-gray-300'
                  }`}
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              ))}
            </div>
            <span className="text-sm text-gray-600">
              {product.rating.toFixed(1)} ({product.reviewCount} reviews)
            </span>
          </div>
        )}
      </div>

      {/* Short Description */}
      {product.shortDescription && (
        <p className="text-gray-700 text-lg">{product.shortDescription}</p>
      )}

      {/* Stock Status */}
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-gray-700">Availability:</span>
        {isOutOfStock ? (
          <span className="text-sm font-semibold text-red-600">Out of Stock</span>
        ) : isLowStock ? (
          <span className="text-sm font-semibold text-orange-600">
            Only {currentStock} left in stock
          </span>
        ) : (
          <span className="text-sm font-semibold text-green-600">In Stock</span>
        )}
      </div>

      {/* Variants */}
      {product.variants && product.variants.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Variant
          </label>
          <div className="flex flex-wrap gap-2">
            {product.variants.map((variant) => (
              <button
                key={variant.id}
                onClick={() => setSelectedVariant(variant.id)}
                disabled={!variant.isActive || variant.stock === 0}
                className={`px-4 py-2 border rounded-lg text-sm font-medium transition-colors ${
                  selectedVariant === variant.id
                    ? 'border-blue-600 bg-blue-50 text-blue-600'
                    : 'border-gray-300 text-gray-700 hover:border-gray-400'
                } ${
                  !variant.isActive || variant.stock === 0
                    ? 'opacity-50 cursor-not-allowed'
                    : ''
                }`}
              >
                {variant.name}
                {variant.stock === 0 && (
                  <span className="block text-xs text-red-600">Out of Stock</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Quantity Selector */}
      {!isOutOfStock && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Quantity
          </label>
          <div className="flex items-center gap-3">
            <button
              onClick={() => handleQuantityChange(-1)}
              disabled={quantity <= 1}
              className="w-10 h-10 flex items-center justify-center border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M20 12H4"
                />
              </svg>
            </button>
            <input
              type="number"
              value={quantity}
              onChange={(e) => {
                const val = parseInt(e.target.value) || 1;
                if (val >= 1 && val <= currentStock) {
                  setQuantity(val);
                }
              }}
              min={1}
              max={currentStock}
              className="w-20 text-center border border-gray-300 rounded-lg px-3 py-2"
            />
            <button
              onClick={() => handleQuantityChange(1)}
              disabled={quantity >= currentStock}
              className="w-10 h-10 flex items-center justify-center border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Add to Cart Message */}
      {addToCartMessage && (
        <div
          className={`p-4 rounded-lg ${
            addToCartMessage.type === 'success'
              ? 'bg-green-50 text-green-800 border border-green-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          {addToCartMessage.text}
        </div>
      )}

      {/* Add to Cart Button */}
      <div className="flex gap-3">
        <button
          onClick={handleAddToCart}
          disabled={isOutOfStock || isAddingToCart}
          className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          {isAddingToCart ? (
            <>
              <svg
                className="animate-spin h-5 w-5"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              Adding...
            </>
          ) : isOutOfStock ? (
            'Out of Stock'
          ) : (
            <>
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
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
              Add to Cart
            </>
          )}
        </button>
        <button className="px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
            />
          </svg>
        </button>
      </div>

      {/* Product Information */}
      <div className="border-t pt-6 space-y-4">
        <div>
          <h3 className="text-lg font-semibold mb-2">Description</h3>
          <p className="text-gray-700 whitespace-pre-line">{product.description}</p>
        </div>

        {product.attributes && Object.keys(product.attributes).length > 0 && (
          <div>
            <h3 className="text-lg font-semibold mb-2">Specifications</h3>
            <dl className="grid grid-cols-2 gap-2">
              {Object.entries(product.attributes).map(([key, value]) => (
                <div key={key} className="border-b border-gray-200 pb-2">
                  <dt className="text-sm font-medium text-gray-600 capitalize">
                    {key.replace(/_/g, ' ')}
                  </dt>
                  <dd className="text-sm text-gray-900">{String(value)}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {(product.weight || product.dimensions) && (
          <div>
            <h3 className="text-lg font-semibold mb-2">Shipping Information</h3>
            <div className="space-y-1 text-sm text-gray-700">
              {product.weight && <p>Weight: {product.weight}kg</p>}
              {product.dimensions && (
                <p>
                  Dimensions: {product.dimensions.length} x {product.dimensions.width}{' '}
                  x {product.dimensions.height} cm
                </p>
              )}
            </div>
          </div>
        )}

        {product.tags && product.tags.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold mb-2">Tags</h3>
            <div className="flex flex-wrap gap-2">
              {product.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="text-sm text-gray-500">
          <p>SKU: {product.sku}</p>
          {product.category && <p>Category: {product.category.name}</p>}
        </div>
      </div>
    </div>
  );
}
