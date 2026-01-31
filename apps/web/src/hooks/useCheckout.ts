'use client';

import { useState, useCallback } from 'react';
import { api } from '@/lib/api';

export interface Address {
  id?: string;
  firstName: string;
  lastName: string;
  company?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone?: string;
}

export interface CheckoutData {
  shippingAddressId?: string;
  billingAddressId?: string;
  shippingAddress?: Address;
  billingAddress?: Address;
  useSameAddress: boolean;
  paymentMethod: 'STRIPE' | 'CARD';
  customerNotes?: string;
}

export interface PaymentIntentResponse {
  clientSecret: string;
  paymentIntentId: string;
  amount: number;
  currency: string;
  orderId: string;
  orderNumber: string;
}

export function useCheckout() {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createPaymentIntent = useCallback(async (amount: number) => {
    const token = localStorage.getItem('auth_token');
    
    if (!token) {
      setError('Please login to continue');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const amountInCents = Math.round(amount * 100);

      const response = await api.post<PaymentIntentResponse>(
        '/payments/create-intent',
        {
          amount: amountInCents,
          currency: 'EUR',
          paymentMethod: 'STRIPE',
        },
        { token }
      );

      setClientSecret(response.clientSecret);
      setOrderId(response.orderId);
      setOrderNumber(response.orderNumber);

      return response;
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to initialize checkout';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const confirmOrder = useCallback(async (paymentIntentId: string) => {
    const token = localStorage.getItem('auth_token');
    
    if (!token || !orderId) {
      setError('Invalid checkout session');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const response = await api.post(
        '/payments/confirm',
        {
          orderId,
          paymentIntentId,
        },
        { token }
      );

      return response;
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to confirm order';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [orderId]);

  const reset = useCallback(() => {
    setClientSecret(null);
    setOrderId(null);
    setOrderNumber(null);
    setError(null);
  }, []);

  return {
    clientSecret,
    orderId,
    orderNumber,
    isLoading,
    error,
    createPaymentIntent,
    confirmOrder,
    reset,
  };
}
