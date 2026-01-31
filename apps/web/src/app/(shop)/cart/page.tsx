'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useCart } from '@/hooks/useCart';
import { VendorCartGroup } from '@/components/cart/VendorCartGroup';
import { CartSummary } from '@/components/cart/CartSummary';

export default function CartPage() {
  const router = useRouter();
  const {
    cart,
    isLoading,
    isUpdating,
    error,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  useEffect(() => {
    if (error) {
      console.error('Cart error:', error);
    }
  }, [error]);

  const handleCheckout = () => {
    if (cart && cart.vendors.length > 0) {
      router.push('/checkout');
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-48 mb-8"></div>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-4">
              <div className="h-48 bg-gray-200 rounded"></div>
              <div className="h-48 bg-gray-200 rounded"></div>
            </div>
            <div className="h-96 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  const isEmpty = !cart || cart.vendors.length === 0;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Shopping Cart</h1>
        {!isEmpty && (
          <button
            onClick={clearCart}
            disabled={isUpdating}
            className="text-sm text-red-600 hover:text-red-700 disabled:opacity-50"
          >
            Clear Cart
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {isEmpty ? (
        <div className="text-center py-16">
          <svg
            className="mx-auto h-24 w-24 text-gray-400 mb-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
            />
          </svg>
          <h3 className="text-xl font-medium text-gray-900 mb-2">
            Your cart is empty
          </h3>
          <p className="text-gray-500 mb-8">
            Start shopping to add items to your cart
          </p>
          <Link
            href="/products"
            className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 transition-colors"
          >
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-3 gap-8">
          <div className="md:col-span-2 space-y-4">
            {cart.vendors.map((vendor) => (
              <VendorCartGroup
                key={vendor.vendorId}
                vendorId={vendor.vendorId}
                vendorName={vendor.vendorName}
                vendorSlug={vendor.vendorSlug}
                vendorLogo={vendor.vendorLogo}
                items={vendor.items}
                subtotal={vendor.subtotal}
                onUpdateQuantity={updateQuantity}
                onRemoveItem={removeItem}
                isUpdating={isUpdating}
              />
            ))}

            <div className="mt-6">
              <Link
                href="/products"
                className="text-blue-600 hover:text-blue-700 font-medium inline-flex items-center"
              >
                <svg
                  className="w-5 h-5 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10 19l-7-7m0 0l7-7m-7 7h18"
                  />
                </svg>
                Continue Shopping
              </Link>
            </div>
          </div>

          <div className="md:col-span-1">
            <CartSummary
              subtotal={cart.subtotal}
              shippingCost={cart.vendors.length * 5.0}
              taxAmount={cart.subtotal * 0.2}
              discount={cart.discount}
              total={cart.total + (cart.vendors.length * 5.0) + (cart.subtotal * 0.2)}
              onCheckout={handleCheckout}
              isLoading={isUpdating}
              disabled={isEmpty}
            />
          </div>
        </div>
      )}
    </div>
  );
}
