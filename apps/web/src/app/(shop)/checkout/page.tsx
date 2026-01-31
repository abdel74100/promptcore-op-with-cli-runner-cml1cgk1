'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Elements } from '@stripe/react-stripe-js';
import { getStripePromise } from '@/lib/stripe';
import { useCart } from '@/hooks/useCart';
import { useCheckout } from '@/hooks/useCheckout';
import { CheckoutForm } from '@/components/checkout/CheckoutForm';
import { OrderSummary } from '@/components/checkout/OrderSummary';

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, isLoading: isCartLoading } = useCart();
  const {
    clientSecret,
    orderId,
    isLoading: isCheckoutLoading,
    error,
    createPaymentIntent,
  } = useCheckout();

  useEffect(() => {
    if (!isCartLoading && (!cart || cart.vendors.length === 0)) {
      router.push('/cart');
      return;
    }

    if (cart && !clientSecret && !isCheckoutLoading) {
      const shippingCost = cart.vendors.length * 5.0;
      const taxAmount = cart.subtotal * 0.2;
      const total = cart.total + shippingCost + taxAmount;
      
      createPaymentIntent(total);
    }
  }, [cart, isCartLoading, clientSecret, isCheckoutLoading, createPaymentIntent, router]);

  const handleSuccess = (orderId: string) => {
    console.log('Payment successful for order:', orderId);
  };

  const handleError = (error: string) => {
    console.error('Payment error:', error);
  };

  if (isCartLoading || isCheckoutLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse max-w-6xl mx-auto">
          <div className="h-8 bg-gray-200 rounded w-48 mb-8"></div>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="space-y-6">
              <div className="h-64 bg-gray-200 rounded"></div>
              <div className="h-64 bg-gray-200 rounded"></div>
            </div>
            <div className="h-96 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-lg">
            <h3 className="font-semibold mb-2">Checkout Error</h3>
            <p className="text-sm">{error}</p>
            <button
              onClick={() => router.push('/cart')}
              className="mt-4 text-sm font-medium text-red-700 hover:text-red-800"
            >
              ← Return to Cart
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!cart || !clientSecret) {
    return null;
  }

  const shippingCost = cart.vendors.length * 5.0;
  const taxAmount = cart.subtotal * 0.2;
  const total = cart.total + shippingCost + taxAmount;
  const amountInCents = Math.round(total * 100);

  const stripePromise = getStripePromise();

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Checkout</h1>

        <div className="grid md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-lg p-6">
              <Elements
                stripe={stripePromise}
                options={{
                  clientSecret,
                  appearance: {
                    theme: 'stripe',
                    variables: {
                      colorPrimary: '#2563eb',
                      colorBackground: '#ffffff',
                      colorText: '#1f2937',
                      colorDanger: '#ef4444',
                      fontFamily: 'system-ui, sans-serif',
                      borderRadius: '8px',
                    },
                  },
                }}
              >
                <CheckoutForm
                  clientSecret={clientSecret}
                  amount={amountInCents}
                  onSuccess={handleSuccess}
                  onError={handleError}
                />
              </Elements>
            </div>

            <div className="bg-blue-50 border border-blue-200 text-blue-800 px-4 py-3 rounded-lg">
              <div className="flex items-start">
                <svg
                  className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                    clipRule="evenodd"
                  />
                </svg>
                <div>
                  <p className="text-sm font-medium">Secure Checkout</p>
                  <p className="text-sm mt-1">
                    Your payment information is encrypted and secure. We never store your card details.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <OrderSummary
              vendors={cart.vendors}
              subtotal={cart.subtotal}
              shippingCost={shippingCost}
              taxAmount={taxAmount}
              discount={cart.discount}
              total={total}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
