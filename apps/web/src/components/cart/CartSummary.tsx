'use client';

import { formatCurrency } from '@/lib/utils';

interface CartSummaryProps {
  subtotal: number;
  shippingCost: number;
  taxAmount: number;
  discount: number;
  total: number;
  onCheckout?: () => void;
  isLoading?: boolean;
  disabled?: boolean;
}

export function CartSummary({
  subtotal,
  shippingCost,
  taxAmount,
  discount,
  total,
  onCheckout,
  isLoading = false,
  disabled = false,
}: CartSummaryProps) {
  return (
    <div className="bg-white rounded-lg shadow p-6 sticky top-6">
      <h2 className="text-xl font-semibold mb-4">Order Summary</h2>
      
      <div className="space-y-3 mb-6">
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
          <span>Tax (estimated)</span>
          <span className="font-medium">{formatCurrency(taxAmount)}</span>
        </div>
        
        {discount > 0 && (
          <div className="flex justify-between text-green-600">
            <span>Discount</span>
            <span className="font-medium">-{formatCurrency(discount)}</span>
          </div>
        )}
        
        <div className="border-t pt-3 mt-3">
          <div className="flex justify-between items-center">
            <span className="text-lg font-semibold">Total</span>
            <span className="text-2xl font-bold">{formatCurrency(total)}</span>
          </div>
        </div>
      </div>
      
      {onCheckout && (
        <button
          onClick={onCheckout}
          disabled={disabled || isLoading}
          className={`w-full py-3 rounded-lg font-medium transition-colors ${
            disabled || isLoading
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          {isLoading ? 'Processing...' : 'Proceed to Checkout'}
        </button>
      )}
      
      <div className="mt-4 text-sm text-gray-500 text-center">
        <p>Secure checkout powered by Stripe</p>
      </div>
    </div>
  );
}
