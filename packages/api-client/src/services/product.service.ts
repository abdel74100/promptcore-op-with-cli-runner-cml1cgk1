/**
 * Product Service - Handles product-related API calls
 */

import { ApiClient } from '../core/client';
import {
  Product,
  ProductCategory,
  ProductVariant,
  CreateProductDto,
  UpdateProductDto,
  QueryProductsDto,
  CreateCategoryDto,
  UpdateCategoryDto,
  PaginatedResponse,
} from '../types';

export class ProductService {
  constructor(private client: ApiClient) {}

  /**
   * Get all products with pagination and filters
   */
  async getProducts(params?: QueryProductsDto): Promise<PaginatedResponse<Product>> {
    const response = await this.client.request<Product[]>('/products', {
      params: params as any,
    });
    return response.data as any;
  }

  /**
   * Get product by ID
   */
  async getProduct(id: string): Promise<Product> {
    const response = await this.client.request<Product>(`/products/${id}`);
    return response.data;
  }

  /**
   * Get product by slug
   */
  async getProductBySlug(slug: string): Promise<Product> {
    const response = await this.client.request<Product>(`/products/slug/${slug}`);
    return response.data;
  }

  /**
   * Create new product (vendor/admin only)
   */
  async createProduct(data: CreateProductDto): Promise<Product> {
    const response = await this.client.request<Product>('/products', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.data;
  }

  /**
   * Update product (vendor/admin only)
   */
  async updateProduct(id: string, data: UpdateProductDto): Promise<Product> {
    const response = await this.client.request<Product>(`/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    return response.data;
  }

  /**
   * Delete product (vendor/admin only)
   */
  async deleteProduct(id: string): Promise<void> {
    await this.client.request(`/products/${id}`, {
      method: 'DELETE',
    });
  }

  /**
   * Get featured products
   */
  async getFeaturedProducts(limit: number = 10): Promise<Product[]> {
    const response = await this.client.request<Product[]>('/products/featured', {
      params: { limit },
    });
    return response.data;
  }

  /**
   * Get products on sale
   */
  async getOnSaleProducts(params?: QueryProductsDto): Promise<PaginatedResponse<Product>> {
    const response = await this.client.request<Product[]>('/products/on-sale', {
      params: params as any,
    });
    return response.data as any;
  }

  /**
   * Get related products
   */
  async getRelatedProducts(id: string, limit: number = 5): Promise<Product[]> {
    const response = await this.client.request<Product[]>(
      `/products/${id}/related`,
      {
        params: { limit },
      }
    );
    return response.data;
  }

  /**
   * Get all categories
   */
  async getCategories(): Promise<ProductCategory[]> {
    const response = await this.client.request<ProductCategory[]>('/categories');
    return response.data;
  }

  /**
   * Get category by ID
   */
  async getCategory(id: string): Promise<ProductCategory> {
    const response = await this.client.request<ProductCategory>(`/categories/${id}`);
    return response.data;
  }

  /**
   * Get category by slug
   */
  async getCategoryBySlug(slug: string): Promise<ProductCategory> {
    const response = await this.client.request<ProductCategory>(
      `/categories/slug/${slug}`
    );
    return response.data;
  }

  /**
   * Create category (admin only)
   */
  async createCategory(data: CreateCategoryDto): Promise<ProductCategory> {
    const response = await this.client.request<ProductCategory>('/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.data;
  }

  /**
   * Update category (admin only)
   */
  async updateCategory(id: string, data: UpdateCategoryDto): Promise<ProductCategory> {
    const response = await this.client.request<ProductCategory>(`/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    return response.data;
  }

  /**
   * Delete category (admin only)
   */
  async deleteCategory(id: string): Promise<void> {
    await this.client.request(`/categories/${id}`, {
      method: 'DELETE',
    });
  }

  /**
   * Get products by category
   */
  async getProductsByCategory(
    categoryId: string,
    params?: QueryProductsDto
  ): Promise<PaginatedResponse<Product>> {
    const response = await this.client.request<Product[]>(
      `/categories/${categoryId}/products`,
      {
        params: params as any,
      }
    );
    return response.data as any;
  }

  /**
   * Get product variants
   */
  async getProductVariants(productId: string): Promise<ProductVariant[]> {
    const response = await this.client.request<ProductVariant[]>(
      `/products/${productId}/variants`
    );
    return response.data;
  }
}
