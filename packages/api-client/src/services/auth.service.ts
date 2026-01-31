/**
 * Authentication API service
 */

import { ApiClient, RequestOptions } from '../core/client';
import {
  RegisterDto,
  LoginDto,
  AuthResponse,
  RefreshTokenDto,
  TokenResponse,
} from '../types/auth';
import { ApiResponse } from '../types/common';

export class AuthService {
  constructor(private client: ApiClient) {}

  /**
   * Register a new user
   */
  async register(data: RegisterDto, options?: RequestOptions): Promise<AuthResponse> {
    const response = await this.client.request<ApiResponse<AuthResponse>>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
      ...options,
    });

    if (!response.data.success || !response.data.data) {
      throw new Error(response.data.error || 'Registration failed');
    }

    return response.data.data;
  }

  /**
   * Login user
   */
  async login(data: LoginDto, options?: RequestOptions): Promise<AuthResponse> {
    const response = await this.client.request<ApiResponse<AuthResponse>>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
      ...options,
    });

    if (!response.data.success || !response.data.data) {
      throw new Error(response.data.error || 'Login failed');
    }

    return response.data.data;
  }

  /**
   * Logout user
   */
  async logout(options?: RequestOptions): Promise<void> {
    await this.client.request('/auth/logout', {
      method: 'POST',
      ...options,
    });
  }

  /**
   * Refresh access token
   */
  async refreshToken(data: RefreshTokenDto, options?: RequestOptions): Promise<TokenResponse> {
    const response = await this.client.request<ApiResponse<TokenResponse>>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify(data),
      ...options,
      skipAuth: true,
    });

    if (!response.data.success || !response.data.data) {
      throw new Error(response.data.error || 'Token refresh failed');
    }

    return response.data.data;
  }

  /**
   * Get current authenticated user
   */
  async me(options?: RequestOptions): Promise<AuthResponse['user']> {
    const response = await this.client.request<ApiResponse<AuthResponse['user']>>('/auth/me', {
      method: 'GET',
      ...options,
    });

    if (!response.data.success || !response.data.data) {
      throw new Error(response.data.error || 'Failed to fetch user');
    }

    return response.data.data;
  }

  /**
   * Request password reset
   */
  async forgotPassword(email: string, options?: RequestOptions): Promise<void> {
    await this.client.request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
      ...options,
      skipAuth: true,
    });
  }

  /**
   * Reset password with token
   */
  async resetPassword(
    token: string,
    newPassword: string,
    options?: RequestOptions
  ): Promise<void> {
    await this.client.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
      ...options,
      skipAuth: true,
    });
  }

  /**
   * Verify email with token
   */
  async verifyEmail(token: string, options?: RequestOptions): Promise<void> {
    await this.client.request('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
      ...options,
      skipAuth: true,
    });
  }

  /**
   * Resend verification email
   */
  async resendVerification(options?: RequestOptions): Promise<void> {
    await this.client.request('/auth/resend-verification', {
      method: 'POST',
      ...options,
    });
  }
}
