/**
 * Web application specific types
 */

import { User, Product, Order } from '@ecommerce/shared';

export interface CartItem {
  product: Product;
  quantity: number;
  selectedVariant?: string;
}

export interface Cart {
  items: CartItem[];
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
}

export interface AuthSession {
  user: User;
  token: string;
  expiresAt: string;
}

export interface CheckoutData {
  shippingAddress: Address;
  billingAddress: Address;
  paymentMethod: 'card' | 'paypal' | 'bank_transfer';
  shippingMethod: string;
}

export interface Address {
  firstName: string;
  lastName: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
}

export interface FilterOptions {
  category?: string;
  priceMin?: number;
  priceMax?: number;
  vendor?: string;
  inStock?: boolean;
  search?: string;
}

export interface SortOption {
  value: string;
  label: string;
}

export interface BreadcrumbItem {
  label: string;
  href: string;
}

export interface SEOProps {
  title: string;
  description: string;
  keywords?: string[];
  ogImage?: string;
  canonical?: string;
}
