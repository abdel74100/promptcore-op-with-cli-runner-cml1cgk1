/**
 * Order Service - Handles order-related API calls
 */

import { ApiClient } from '../core/client';
import {
  Order,
  SubOrder,
  CreateOrderDto,
  QueryOrdersDto,
  PaginatedResponse,
} from '../types';

export class OrderService {
  constructor(private client: ApiClient) {}

  /**
   * Get all orders for current user
   */
  async getOrders(params?: QueryOrdersDto): Promise<PaginatedResponse<Order>> {
    const response = await this.client.request<Order[]>('/orders', {
      params: params as any,
    });
    return response.data as any;
  }

  /**
   * Get order by ID
   */
  async getOrder(id: string): Promise<Order> {
    const response = await this.client.request<Order>(`/orders/${id}`);
    return response.data;
  }

  /**
   * Get order by order number
   */
  async getOrderByNumber(orderNumber: string): Promise<Order> {
    const response = await this.client.request<Order>(
      `/orders/number/${orderNumber}`
    );
    return response.data;
  }

  /**
   * Create new order from cart
   */
  async createOrder(data: CreateOrderDto): Promise<Order> {
    const response = await this.client.request<Order>('/orders', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.data;
  }

  /**
   * Cancel order
   */
  async cancelOrder(id: string, reason?: string): Promise<Order> {
    const response = await this.client.request<Order>(`/orders/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
    return response.data;
  }

  /**
   * Get sub-order details
   */
  async getSubOrder(orderId: string, subOrderId: string): Promise<SubOrder> {
    const response = await this.client.request<SubOrder>(
      `/orders/${orderId}/sub-orders/${subOrderId}`
    );
    return response.data;
  }

  /**
   * Track order shipment
   */
  async trackOrder(id: string): Promise<{
    trackingNumber?: string;
    trackingUrl?: string;
    status: string;
    updates: Array<{
      status: string;
      timestamp: string;
      location?: string;
      description?: string;
    }>;
  }> {
    const response = await this.client.request(`/orders/${id}/track`);
    return response.data;
  }

  /**
   * Get vendor orders (vendor only)
   */
  async getVendorOrders(params?: QueryOrdersDto): Promise<PaginatedResponse<SubOrder>> {
    const response = await this.client.request<SubOrder[]>('/orders/vendor', {
      params: params as any,
    });
    return response.data as any;
  }

  /**
   * Update sub-order status (vendor only)
   */
  async updateSubOrderStatus(
    subOrderId: string,
    status: string,
    trackingNumber?: string,
    trackingUrl?: string
  ): Promise<SubOrder> {
    const response = await this.client.request<SubOrder>(
      `/orders/sub-orders/${subOrderId}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, trackingNumber, trackingUrl }),
      }
    );
    return response.data;
  }

  /**
   * Get all orders (admin only)
   */
  async getAllOrders(params?: QueryOrdersDto): Promise<PaginatedResponse<Order>> {
    const response = await this.client.request<Order[]>('/orders/admin', {
      params: params as any,
    });
    return response.data as any;
  }
}
