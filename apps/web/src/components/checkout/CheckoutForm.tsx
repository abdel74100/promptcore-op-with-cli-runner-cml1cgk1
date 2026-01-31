'use client';

import { useState, FormEvent } from 'react';
import { PaymentElement, AddressElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { useRouter } from 'next/navigation';

interface CheckoutFormProps {
  clientSecret: string;
  amount: number;
  onSuccess?: (orderId: string) => void;
  onError?: (error: string) => void;
}

export function CheckoutForm({
  clientSecret,
  amount,
  onSuccess,
  onError,
}: CheckoutFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const { error: submitError } = await elements.submit();
      
      if (submitError) {
        setErrorMessage(submitError.message || 'Please check your payment details');
        setIsProcessing(false);
        if (onError) {
          onError(submitError.message || 'Payment validation failed');
        }
        return;
      }

      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        clientSecret,
        confirmParams: {
          return_url: `${window.location.origin}/checkout/success`,
        },
        redirect: 'if_required',
      });

      if (error) {
        setErrorMessage(error.message || 'Payment failed. Please try again.');
        setIsProcessing(false);
        if (onError) {
          onError(error.message || 'Payment failed');
        }
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        const orderId = paymentIntent.metadata?.orderId;
        if (orderId && onSuccess) {
          onSuccess(orderId);
        }
        router.push(`/checkout/success?payment_intent=${paymentIntent.id}`);
      }
    } catch (err: any) {
      const message = err?.message || 'An unexpected error occurred';
      setErrorMessage(message);
      setIsProcessing(false);
      if (onError) {
        onError(message);
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4">Shipping Address</h3>
        <AddressElement
          options={{
            mode: 'shipping',
            allowedCountries: ['US', 'CA', 'GB', 'FR', 'DE', 'ES', 'IT'],
            fields: {
              phone: 'always',
            },
          }}
        />
      </div>

      <div>
        <h3 className="text-lg font-semibold mb-4">Payment Details</h3>
        <PaymentElement
          options={{
            layout: 'tabs',
            fields: {
              billingDetails: {
                address: 'auto',
              },
            },
          }}
        />
      </div>

      {errorMessage && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          <p className="text-sm font-medium">{errorMessage}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={!stripe || !elements || isProcessing}
        className={`w-full py-4 rounded-lg font-semibold text-lg transition-colors ${
          !stripe || !elements || isProcessing
            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
            : 'bg-blue-600 text-white hover:bg-blue-700'
        }`}
      >
        {isProcessing ? 'Processing...' : `Pay ${(amount / 100).toFixed(2)} EUR`}
      </button>

      <p className="text-sm text-gray-500 text-center">
        Your payment information is secure and encrypted
      </p>
    </form>
  );
}
