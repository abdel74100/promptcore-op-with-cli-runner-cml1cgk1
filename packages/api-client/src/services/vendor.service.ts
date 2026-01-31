/**
 * Vendor Service - Handles vendor-related API calls
 */

import { ApiClient } from '../core/client';
import {
  Vendor,
  CreateVendorDto,
  UpdateVendorDto,
  QueryVendorsDto,
  PaginatedResponse,
} from '../types';

export class VendorService {
  constructor(private client: ApiClient) {}

  /**
   * Get all vendors
   */
  async getVendors(params?: QueryVendorsDto): Promise<PaginatedResponse<Vendor>> {
    const response = await this.client.request<Vendor[]>('/vendors', {
      params: params as any,
    });
    return response.data as any;
  }

  /**
   * Get vendor by ID
   */
  async getVendor(id: string): Promise<Vendor> {
    const response = await this.client.request<Vendor>(`/vendors/${id}`);
    return response.data;
  }

  /**
   * Get vendor by slug
   */
  async getVendorBySlug(slug: string): Promise<Vendor> {
    const response = await this.client.request<Vendor>(`/vendors/slug/${slug}`);
    return response.data;
  }

  /**
   * Get current vendor profile (vendor only)
   */
  async getMyVendor(): Promise<Vendor> {
    const response = await this.client.request<Vendor>('/vendors/me');
    return response.data;
  }

  /**
   * Create vendor application
   */
  async createVendor(data: CreateVendorDto): Promise<Vendor> {
    const response = await this.client.request<Vendor>('/vendors', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.data;
  }

  /**
   * Update vendor profile (vendor only)
   */
  async updateVendor(id: string, data: UpdateVendorDto): Promise<Vendor> {
    const response = await this.client.request<Vendor>(`/vendors/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    return response.data;
  }

  /**
   * Delete vendor (admin only)
   */
  async deleteVendor(id: string): Promise<void> {
    await this.client.request(`/vendors/${id}`, {
      method: 'DELETE',
    });
  }

  /**
   * Approve vendor application (admin only)
   */
  async approveVendor(id: string): Promise<Vendor> {
    const response = await this.client.request<Vendor>(`/vendors/${id}/approve`, {
      method: 'POST',
    });
    return response.data;
  }

  /**
   * Reject vendor application (admin only)
   */
  async rejectVendor(id: string, reason: string): Promise<Vendor> {
    const response = await this.client.request<Vendor>(`/vendors/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
    return response.data;
  }

  /**
   * Suspend vendor (admin only)
   */
  async suspendVendor(id: string, reason: string): Promise<Vendor> {
    const response = await this.client.request<Vendor>(`/vendors/${id}/suspend`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
    return response.data;
  }

  /**
   * Reactivate vendor (admin only)
   */
  async reactivateVendor(id: string): Promise<Vendor> {
    const response = await this.client.request<Vendor>(`/vendors/${id}/reactivate`, {
      method: 'POST',
    });
    return response.data;
  }

  /**
   * Get vendor statistics
   */
  async getVendorStats(id: string): Promise<{
    totalSales: number;
    totalOrders: number;
    totalProducts: number;
    averageRating: number;
    totalReviews: number;
    pendingPayouts: number;
    monthlyStats: Array<{
      month: string;
      sales: number;
      orders: number;
    }>;
  }> {
    const response = await this.client.request(`/vendors/${id}/stats`);
    return response.data;
  }

  /**
   * Get vendor dashboard stats (vendor only)
   */
  async getDashboardStats(): Promise<{
    todaySales: number;
    todayOrders: number;
    pendingOrders: number;
    lowStockProducts: number;
    recentOrders: any[];
    salesChart: Array<{ date: string; amount: number }>;
  }> {
    const response = await this.client.request('/vendors/dashboard/stats');
    return response.data;
  }
}
