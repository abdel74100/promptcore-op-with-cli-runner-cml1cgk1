'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Trash2, Minus, Plus } from 'lucide-react';

interface CartItemProps {
  item: {
    id: string;
    productId: string;
    productName: string;
    productSlug: string;
    productImage?: string;
    variantId?: string;
    variantName?: string;
    quantity: number;
    price: number;
    compareAtPrice?: number;
    stock: number;
    isAvailable: boolean;
    subtotal: number;
  };
  onUpdateQuantity: (itemId: string, quantity: number) => Promise<void>;
  onRemove: (itemId: string) => Promise<void>;
  isUpdating: boolean;
}

export function CartItem({ item, onUpdateQuantity, onRemove, isUpdating }: CartItemProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleQuantityChange = async (newQuantity: number) => {
    if (newQuantity < 1 || newQuantity > item.stock || isLoading) return;

    setIsLoading(true);
    try {
      await onUpdateQuantity(item.id, newQuantity);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemove = async () => {
    if (isLoading) return;

    setIsLoading(true);
    try {
      await onRemove(item.id);
    } finally {
      setIsLoading(false);
    }
  };

  const isUnavailable = !item.isAvailable || item.stock < 1;
  const disabled = isLoading || isUpdating || isUnavailable;

  return (
    <div className={`flex gap-4 py-4 ${isUnavailable ? 'opacity-50' : ''}`}>
      <div className="relative w-24 h-24 flex-shrink-0 bg-gray-100 rounded-lg overflow-hidden">
        {item.productImage ? (
          <Image
            src={item.productImage}
            alt={item.productName}
            fill
            className="object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            No image
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex justify-between gap-4">
          <div className="flex-1">
            <Link
              href={`/products/${item.productSlug}`}
              className="font-medium hover:text-blue-600 line-clamp-2"
            >
              {item.productName}
            </Link>
            {item.variantName && (
              <p className="text-sm text-gray-600 mt-1">{item.variantName}</p>
            )}
            {isUnavailable && (
              <p className="text-sm text-red-600 mt-1 font-medium">
                {item.stock < 1 ? 'Out of stock' : 'Unavailable'}
              </p>
            )}
            {!isUnavailable && item.quantity > item.stock && (
              <p className="text-sm text-orange-600 mt-1">
                Only {item.stock} available
              </p>
            )}
          </div>

          <div className="text-right">
            <div className="font-semibold">
              €{item.price.toFixed(2)}
            </div>
            {item.compareAtPrice && item.compareAtPrice > item.price && (
              <div className="text-sm text-gray-500 line-through">
                €{item.compareAtPrice.toFixed(2)}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between mt-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleQuantityChange(item.quantity - 1)}
              disabled={disabled || item.quantity <= 1}
              className="p-1 rounded-md border hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Decrease quantity"
            >
              <Minus className="w-4 h-4" />
            </button>
            
            <span className="w-12 text-center font-medium">
              {item.quantity}
            </span>

            <button
              onClick={() => handleQuantityChange(item.quantity + 1)}
              disabled={disabled || item.quantity >= item.stock}
              className="p-1 rounded-md border hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Increase quantity"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="font-semibold text-lg">
              €{item.subtotal.toFixed(2)}
            </div>

            <button
              onClick={handleRemove}
              disabled={disabled}
              className="p-2 text-red-600 hover:bg-red-50 rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Remove item"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
