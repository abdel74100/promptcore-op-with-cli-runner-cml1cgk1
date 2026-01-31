'use client';

import { CartItem } from './CartItem';
import { formatCurrency } from '@/lib/utils';

interface CartItemData {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  productImage?: string;
  vendorId: string;
  vendorName: string;
  variantId?: string;
  variantName?: string;
  quantity: number;
  price: number;
  stock: number;
  isAvailable: boolean;
  subtotal: number;
}

interface VendorCartGroupProps {
  vendorId: string;
  vendorName: string;
  vendorSlug: string;
  vendorLogo?: string;
  items: CartItemData[];
  subtotal: number;
  onUpdateQuantity: (itemId: string, quantity: number) => Promise<void>;
  onRemoveItem: (itemId: string) => Promise<void>;
  isUpdating?: boolean;
}

export function VendorCartGroup({
  vendorId,
  vendorName,
  vendorSlug,
  vendorLogo,
  items,
  subtotal,
  onUpdateQuantity,
  onRemoveItem,
  isUpdating = false,
}: VendorCartGroupProps) {
  return (
    <div className="bg-white rounded-lg shadow mb-4 overflow-hidden">
      <div className="bg-gray-50 px-6 py-4 border-b flex items-center gap-3">
        {vendorLogo && (
          <img
            src={vendorLogo}
            alt={vendorName}
            className="w-10 h-10 rounded-full object-cover"
          />
        )}
        <div className="flex-1">
          <h3 className="font-semibold text-lg">{vendorName}</h3>
          <p className="text-sm text-gray-500">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm text-gray-500">Subtotal</p>
          <p className="font-semibold">{formatCurrency(subtotal)}</p>
        </div>
      </div>
      
      <div className="divide-y">
        {items.map((item) => (
          <CartItem
            key={item.id}
            item={item}
            onUpdateQuantity={onUpdateQuantity}
            onRemove={onRemoveItem}
            isUpdating={isUpdating}
          />
        ))}
      </div>
    </div>
  );
}
