/**
 * Cart Service - Handles shopping cart API calls
 */

import { ApiClient } from '../core/client';
import {
  Cart,
  CartItem,
  AddToCartDto,
  UpdateCartItemDto,
  CartSummary,
} from '../types';

export class CartService {
  constructor(private client: ApiClient) {}

  /**
   * Get current user's cart
   */
  async getCart(): Promise<Cart> {
    const response = await this.client.request<Cart>('/cart');
    return response.data;
  }

  /**
   * Add item to cart
   */
  async addItem(data: AddToCartDto): Promise<CartItem> {
    const response = await this.client.request<CartItem>('/cart/items', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.data;
  }

  /**
   * Update cart item quantity
   */
  async updateItem(itemId: string, data: UpdateCartItemDto): Promise<CartItem> {
    const response = await this.client.request<CartItem>(`/cart/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    return response.data;
  }

  /**
   * Remove item from cart
   */
  async removeItem(itemId: string): Promise<void> {
    await this.client.request(`/cart/items/${itemId}`, {
      method: 'DELETE',
    });
  }

  /**
   * Clear entire cart
   */
  async clearCart(): Promise<void> {
    await this.client.request('/cart', {
      method: 'DELETE',
    });
  }

  /**
   * Get cart summary with calculated totals
   */
  async getCartSummary(): Promise<CartSummary> {
    const response = await this.client.request<CartSummary>('/cart/summary');
    return response.data;
  }

  /**
   * Sync cart items (merge local cart with server)
   */
  async syncCart(items: AddToCartDto[]): Promise<Cart> {
    const response = await this.client.request<Cart>('/cart/sync', {
      method: 'POST',
      body: JSON.stringify({ items }),
    });
    return response.data;
  }
}
