'use client';

import Image from 'next/image';
import { formatCurrency } from '@/lib/utils';

interface OrderItem {
  id: string;
  productName: string;
  productImage?: string;
  variantName?: string;
  quantity: number;
  price: number;
  subtotal: number;
}

interface VendorGroup {
  vendorId: string;
  vendorName: string;
  items: OrderItem[];
  subtotal: number;
}

interface OrderSummaryProps {
  vendors: VendorGroup[];
  subtotal: number;
  shippingCost: number;
  taxAmount: number;
  discount: number;
  total: number;
  isCollapsible?: boolean;
}

export function OrderSummary({
  vendors,
  subtotal,
  shippingCost,
  taxAmount,
  discount,
  total,
  isCollapsible = false,
}: OrderSummaryProps) {
  const totalItems = vendors.reduce((sum, vendor) => 
    sum + vendor.items.reduce((itemSum, item) => itemSum + item.quantity, 0), 0
  );

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold">Order Summary</h2>
        <span className="text-sm text-gray-500">
          {totalItems} {totalItems === 1 ? 'item' : 'items'}
        </span>
      </div>

      <div className="space-y-4 mb-6 max-h-96 overflow-y-auto">
        {vendors.map((vendor) => (
          <div key={vendor.vendorId} className="border-b pb-4 last:border-b-0">
            <p className="text-sm font-medium text-gray-700 mb-2">
              {vendor.vendorName}
            </p>
            <div className="space-y-3">
              {vendor.items.map((item) => (
                <div key={item.id} className="flex gap-3">
                  {item.productImage && (
                    <div className="relative w-16 h-16 flex-shrink-0 rounded overflow-hidden bg-gray-100">
                      <Image
                        src={item.productImage}
                        alt={item.productName}
                        fill
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium text-gray-900 truncate">
                      {item.productName}
                    </h4>
                    {item.variantName && (
                      <p className="text-xs text-gray-500">{item.variantName}</p>
                    )}
                    <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                  </div>
                  <div className="text-sm font-medium text-gray-900">
                    {formatCurrency(item.subtotal)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t pt-4 space-y-2">
        <div className="flex justify-between text-gray-600">
          <span>Subtotal</span>
          <span className="font-medium">{formatCurrency(subtotal)}</span>
        </div>
        
        <div className="flex justify-between text-gray-600">
          <span>Shipping</span>
          <span className="font-medium">
            {shippingCost === 0 ? 'FREE' : formatCurrency(shippingCost)}
          </span>
        </div>
        
        <div className="flex justify-between text-gray-600">
          <span>Tax</span>
          <span className="font-medium">{formatCurrency(taxAmount)}</span>
        </div>
        
        {discount > 0 && (
          <div className="flex justify-between text-green-600">
            <span>Discount</span>
            <span className="font-medium">-{formatCurrency(discount)}</span>
          </div>
        )}
        
        <div className="border-t pt-2 mt-2">
          <div className="flex justify-between items-center">
            <span className="text-lg font-semibold">Total</span>
            <span className="text-2xl font-bold">{formatCurrency(total)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
