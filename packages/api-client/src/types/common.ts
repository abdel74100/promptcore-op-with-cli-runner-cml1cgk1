/**
 * Common types for API client
 */

export interface ApiClientConfig {
  baseURL: string;
  apiVersion?: string;
  timeout?: number;
  headers?: Record<string, string>;
  credentials?: RequestCredentials;
  onError?: (error: ApiError) => void;
  onUnauthorized?: () => void;
  getAccessToken?: () => string | null | Promise<string | null>;
  refreshToken?: () => Promise<string | null>;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  statusCode?: number;
}

export interface ApiError {
  message: string;
  statusCode: number;
  error?: string;
  errors?: Record<string, string[]>;
  stack?: string;
}

export enum HttpMethod {
  GET = 'GET',
  POST = 'POST',
  PUT = 'PUT',
  PATCH = 'PATCH',
  DELETE = 'DELETE',
}

export interface RequestOptions {
  params?: Record<string, any>;
  headers?: Record<string, string>;
  timeout?: number;
  signal?: AbortSignal;
  skipAuth?: boolean;
}

export type RequestConfig = RequestOptions & {
  method: HttpMethod;
  url: string;
  data?: any;
};
