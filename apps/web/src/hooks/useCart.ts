'use client';

import { useState, useCallback, useEffect } from 'react';
import { api } from '@/lib/api';
import { useAuth } from './useAuth';

export interface CartItem {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  productImage?: string;
  vendorId: string;
  vendorName: string;
  vendorSlug: string;
  variantId?: string;
  variantName?: string;
  quantity: number;
  price: number;
  compareAtPrice?: number;
  stock: number;
  isAvailable: boolean;
  subtotal: number;
  discount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface VendorCartGroup {
  vendorId: string;
  vendorName: string;
  vendorSlug: string;
  vendorLogo?: string;
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  discount: number;
  total: number;
}

export interface Cart {
  vendors: VendorCartGroup[];
  totalItems: number;
  totalQuantity: number;
  subtotal: number;
  discount: number;
  total: number;
  updatedAt: string;
}

export interface CartSummary {
  itemCount: number;
  totalQuantity: number;
  total: number;
}

export function useCart() {
  const { user, token } = useAuth();
  const [cart, setCart] = useState<Cart | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCart = useCallback(async () => {
    if (!token) {
      setCart(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const data = await api.get<Cart>('/cart', { token });
      setCart(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch cart');
      console.error('Error fetching cart:', err);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  const fetchCartSummary = useCallback(async (): Promise<CartSummary | null> => {
    if (!token) return null;

    try {
      const data = await api.get<CartSummary>('/cart/summary', { token });
      return data;
    } catch (err) {
      console.error('Error fetching cart summary:', err);
      return null;
    }
  }, [token]);

  const addToCart = useCallback(
    async (productId: string, variantId?: string, quantity: number = 1) => {
      if (!token) {
        throw new Error('Please login to add items to cart');
      }

      setIsUpdating(true);
      setError(null);

      try {
        const data = await api.post<Cart>(
          '/cart',
          { productId, variantId, quantity },
          { token }
        );
        setCart(data);
        return data;
      } catch (err: any) {
        const errorMessage = err.message || 'Failed to add item to cart';
        setError(errorMessage);
        throw new Error(errorMessage);
      } finally {
        setIsUpdating(false);
      }
    },
    [token]
  );

  const updateCartItem = useCallback(
    async (cartItemId: string, quantity: number) => {
      if (!token) {
        throw new Error('Please login to update cart');
      }

      setIsUpdating(true);
      setError(null);

      try {
        const data = await api.patch<Cart>(
          `/cart/${cartItemId}`,
          { quantity },
          { token }
        );
        setCart(data);
        return data;
      } catch (err: any) {
        const errorMessage = err.message || 'Failed to update cart item';
        setError(errorMessage);
        throw new Error(errorMessage);
      } finally {
        setIsUpdating(false);
      }
    },
    [token]
  );

  const updateQuantity = useCallback(
    async (cartItemId: string, quantity: number) => {
      return updateCartItem(cartItemId, quantity);
    },
    [updateCartItem]
  );

  const removeFromCart = useCallback(
    async (cartItemId: string) => {
      if (!token) {
        throw new Error('Please login to remove items from cart');
      }

      setIsUpdating(true);
      setError(null);

      try {
        const data = await api.delete<Cart>(`/cart/${cartItemId}`, { token });
        setCart(data);
        return data;
      } catch (err: any) {
        const errorMessage = err.message || 'Failed to remove cart item';
        setError(errorMessage);
        throw new Error(errorMessage);
      } finally {
        setIsUpdating(false);
      }
    },
    [token]
  );

  const removeItem = useCallback(
    async (cartItemId: string) => {
      return removeFromCart(cartItemId);
    },
    [removeFromCart]
  );

  const clearCart = useCallback(async () => {
    if (!token) {
      throw new Error('Please login to clear cart');
    }

    setIsUpdating(true);
    setError(null);

    try {
      await api.delete('/cart', { token });
      setCart({
        vendors: [],
        totalItems: 0,
        totalQuantity: 0,
        subtotal: 0,
        discount: 0,
        total: 0,
        updatedAt: new Date().toISOString(),
      });
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to clear cart';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsUpdating(false);
    }
  }, [token]);

  useEffect(() => {
    if (user && token) {
      fetchCart();
    }
  }, [user, token, fetchCart]);

  return {
    cart,
    isLoading,
    isUpdating,
    error,
    fetchCart,
    fetchCartSummary,
    addToCart,
    updateCartItem,
    updateQuantity,
    removeFromCart,
    removeItem,
    clearCart,
    isEmpty: !cart || cart.totalItems === 0,
    itemCount: cart?.totalItems || 0,
    total: cart?.total || 0,
  };
}
