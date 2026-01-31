/**
 * Cart-related types
 */

export interface CartItem {
  id: string;
  userId: string;
  productId: string;
  variantId?: string;
  quantity: number;
  price: number;
  createdAt: string;
  updatedAt: string;
  product?: {
    id: string;
    name: string;
    slug: string;
    images: string[];
    vendorId: string;
    stock: number;
  };
  variant?: {
    id: string;
    name: string;
    sku: string;
    image?: string;
  };
}

export interface Cart {
  items: CartItem[];
  subtotal: number;
  itemCount: number;
}

export interface AddToCartDto {
  productId: string;
  variantId?: string;
  quantity: number;
}

export interface UpdateCartItemDto {
  quantity: number;
}

export interface CartSummary {
  items: Array<{
    id: string;
    productId: string;
    variantId?: string;
    quantity: number;
    price: number;
    subtotal: number;
    product: {
      name: string;
      slug: string;
      image: string;
      vendorId: string;
    };
  }>;
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
  itemCount: number;
}
