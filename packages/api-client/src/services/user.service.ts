/**
 * User Service - Handles user-related API calls
 */

import { ApiClient } from '../core/client';
import {
  User,
  UserProfile,
  UserAddress,
  UpdateUserDto,
  ChangePasswordDto,
  CreateAddressDto,
  UpdateAddressDto,
  QueryUsersDto,
  PaginatedResponse,
} from '../types';

export class UserService {
  constructor(private client: ApiClient) {}

  /**
   * Get current user profile
   */
  async getProfile(): Promise<User> {
    const response = await this.client.request<User>('/users/profile');
    return response.data;
  }

  /**
   * Update current user profile
   */
  async updateProfile(data: UpdateUserDto): Promise<User> {
    const response = await this.client.request<User>('/users/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    return response.data;
  }

  /**
   * Change password
   */
  async changePassword(data: ChangePasswordDto): Promise<void> {
    await this.client.request('/users/password', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  /**
   * Get user addresses
   */
  async getAddresses(): Promise<UserAddress[]> {
    const response = await this.client.request<UserAddress[]>('/users/addresses');
    return response.data;
  }

  /**
   * Get address by ID
   */
  async getAddress(id: string): Promise<UserAddress> {
    const response = await this.client.request<UserAddress>(`/users/addresses/${id}`);
    return response.data;
  }

  /**
   * Create new address
   */
  async createAddress(data: CreateAddressDto): Promise<UserAddress> {
    const response = await this.client.request<UserAddress>('/users/addresses', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.data;
  }

  /**
   * Update address
   */
  async updateAddress(id: string, data: UpdateAddressDto): Promise<UserAddress> {
    const response = await this.client.request<UserAddress>(`/users/addresses/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    return response.data;
  }

  /**
   * Delete address
   */
  async deleteAddress(id: string): Promise<void> {
    await this.client.request(`/users/addresses/${id}`, {
      method: 'DELETE',
    });
  }

  /**
   * Set default address
   */
  async setDefaultAddress(id: string): Promise<UserAddress> {
    const response = await this.client.request<UserAddress>(
      `/users/addresses/${id}/set-default`,
      {
        method: 'PATCH',
      }
    );
    return response.data;
  }

  /**
   * Get all users (admin only)
   */
  async getUsers(params?: QueryUsersDto): Promise<PaginatedResponse<User>> {
    const response = await this.client.request<User[]>('/users', {
      params: params as any,
    });
    return response.data as any;
  }

  /**
   * Get user by ID (admin only)
   */
  async getUserById(id: string): Promise<User> {
    const response = await this.client.request<User>(`/users/${id}`);
    return response.data;
  }

  /**
   * Update user (admin only)
   */
  async updateUser(id: string, data: UpdateUserDto): Promise<User> {
    const response = await this.client.request<User>(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    return response.data;
  }

  /**
   * Delete user (admin only)
   */
  async deleteUser(id: string): Promise<void> {
    await this.client.request(`/users/${id}`, {
      method: 'DELETE',
    });
  }
}
