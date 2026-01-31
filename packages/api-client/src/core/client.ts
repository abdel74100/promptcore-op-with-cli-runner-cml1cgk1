import { ApiError, NetworkError, ValidationError, AuthenticationError } from './errors';
import { Interceptor, RequestConfig, ResponseData } from './interceptors';

export interface ApiClientConfig {
  baseURL: string;
  timeout?: number;
  headers?: Record<string, string>;
  interceptors?: {
    request?: Interceptor['onRequest'][];
    response?: Interceptor['onResponse'][];
    error?: Interceptor['onError'][];
  };
}

export interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined | null>;
  timeout?: number;
  retries?: number;
  retryDelay?: number;
}

export class ApiClient {
  private config: ApiClientConfig;
  private requestInterceptors: Interceptor['onRequest'][] = [];
  private responseInterceptors: Interceptor['onResponse'][] = [];
  private errorInterceptors: Interceptor['onError'][] = [];

  constructor(config: ApiClientConfig) {
    this.config = {
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
      ...config,
    };

    if (config.interceptors) {
      this.requestInterceptors = config.interceptors.request || [];
      this.responseInterceptors = config.interceptors.response || [];
      this.errorInterceptors = config.interceptors.error || [];
    }
  }

  /**
   * Add request interceptor
   */
  addRequestInterceptor(interceptor: Interceptor['onRequest']): void {
    this.requestInterceptors.push(interceptor);
  }

  /**
   * Add response interceptor
   */
  addResponseInterceptor(interceptor: Interceptor['onResponse']): void {
    this.responseInterceptors.push(interceptor);
  }

  /**
   * Add error interceptor
   */
  addErrorInterceptor(interceptor: Interceptor['onError']): void {
    this.errorInterceptors.push(interceptor);
  }

  /**
   * Build URL with query parameters
   */
  private buildURL(endpoint: string, params?: Record<string, any>): string {
    const url = new URL(endpoint, this.config.baseURL);

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (Array.isArray(value)) {
            value.forEach((v) => url.searchParams.append(key, String(v)));
          } else {
            url.searchParams.set(key, String(value));
          }
        }
      });
    }

    return url.toString();
  }

  /**
   * Apply request interceptors
   */
  private async applyRequestInterceptors(
    config: RequestConfig
  ): Promise<RequestConfig> {
    let modifiedConfig = config;

    for (const interceptor of this.requestInterceptors) {
      if (interceptor) {
        modifiedConfig = await interceptor(modifiedConfig);
      }
    }

    return modifiedConfig;
  }

  /**
   * Apply response interceptors
   */
  private async applyResponseInterceptors<T>(
    response: ResponseData<T>
  ): Promise<ResponseData<T>> {
    let modifiedResponse = response;

    for (const interceptor of this.responseInterceptors) {
      if (interceptor) {
        modifiedResponse = await interceptor(modifiedResponse);
      }
    }

    return modifiedResponse;
  }

  /**
   * Apply error interceptors
   */
  private async applyErrorInterceptors(error: ApiError): Promise<ApiError> {
    let modifiedError = error;

    for (const interceptor of this.errorInterceptors) {
      if (interceptor) {
        modifiedError = await interceptor(modifiedError);
      }
    }

    return modifiedError;
  }

  /**
   * Make HTTP request with timeout support
   */
  private async fetchWithTimeout(
    url: string,
    options: RequestInit,
    timeout: number
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      return response;
    } catch (error: any) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        throw new NetworkError('Request timeout', { timeout });
      }
      throw error;
    }
  }

  /**
   * Retry logic with exponential backoff
   */
  private async retryRequest<T>(
    fn: () => Promise<T>,
    retries: number,
    delay: number
  ): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      if (retries === 0) {
        throw error;
      }

      await new Promise((resolve) => setTimeout(resolve, delay));
      return this.retryRequest(fn, retries - 1, delay * 2);
    }
  }

  /**
   * Convert Headers to plain object
   */
  private headersToObject(headers: Headers): Record<string, string> {
    const result: Record<string, string> = {};
    headers.forEach((value, key) => {
      result[key] = value;
    });
    return result;
  }

  /**
   * Main request method
   */
  async request<T = any>(
    endpoint: string,
    options: RequestOptions = {}
  ): Promise<ResponseData<T>> {
    const {
      params,
      timeout = this.config.timeout!,
      retries = 0,
      retryDelay = 1000,
      headers,
      ...fetchOptions
    } = options;

    const url = this.buildURL(endpoint, params);

    const requestConfig: RequestConfig = {
      url,
      method: fetchOptions.method || 'GET',
      headers: {
        ...this.config.headers,
        ...(headers as Record<string, string>),
      },
      body: fetchOptions.body,
    };

    try {
      const modifiedConfig = await this.applyRequestInterceptors(requestConfig);

      const makeRequest = async (): Promise<Response> => {
        return this.fetchWithTimeout(
          modifiedConfig.url,
          {
            method: modifiedConfig.method,
            headers: modifiedConfig.headers as HeadersInit,
            body: modifiedConfig.body,
            ...fetchOptions,
          },
          timeout
        );
      };

      const response = await (retries > 0
        ? this.retryRequest(makeRequest, retries, retryDelay)
        : makeRequest());

      const contentType = response.headers.get('content-type');
      let data: any;

      if (contentType?.includes('application/json')) {
        data = await response.json();
      } else if (contentType?.includes('text/')) {
        data = await response.text();
      } else {
        data = await response.blob();
      }

      if (!response.ok) {
        let error: ApiError;

        switch (response.status) {
          case 400:
            error = new ValidationError(
              data.message || 'Validation failed',
              data.errors || data
            );
            break;
          case 401:
            error = new AuthenticationError(
              data.message || 'Authentication required'
            );
            break;
          case 403:
            error = new ApiError(
              data.message || 'Access forbidden',
              response.status,
              data
            );
            break;
          case 404:
            error = new ApiError(
              data.message || 'Resource not found',
              response.status,
              data
            );
            break;
          case 409:
            error = new ApiError(
              data.message || 'Resource conflict',
              response.status,
              data
            );
            break;
          case 422:
            error = new ValidationError(
              data.message || 'Unprocessable entity',
              data.errors || data
            );
            break;
          case 429:
            error = new ApiError(
              data.message || 'Too many requests',
              response.status,
              data
            );
            break;
          case 500:
          case 502:
          case 503:
          case 504:
            error = new ApiError(
              data.message || 'Server error',
              response.status,
              data
            );
            break;
          default:
            error = new ApiError(
              data.message || 'Request failed',
              response.status,
              data
            );
        }

        const modifiedError = await this.applyErrorInterceptors(error);
        throw modifiedError;
      }

      const responseData: ResponseData<T> = {
        data,
        status: response.status,
        statusText: response.statusText,
        headers: this.headersToObject(response.headers),
      };

      return this.applyResponseInterceptors(responseData);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }

      if (error instanceof Error) {
        const networkError = new NetworkError(error.message, {
          originalError: error,
        });
        const modifiedError = await this.applyErrorInterceptors(networkError);
        throw modifiedError;
      }

      throw error;
    }
  }

  /**
   * GET request
   */
  async get<T = any>(
    endpoint: string,
    options?: Omit<RequestOptions, 'method' | 'body'>
  ): Promise<ResponseData<T>> {
    return this.request<T>(endpoint, { ...options, method: 'GET' });
  }

  /**
   * POST request
   */
  async post<T = any>(
    endpoint: string,
    data?: any,
    options?: Omit<RequestOptions, 'method' | 'body'>
  ): Promise<ResponseData<T>> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * PUT request
   */
  async put<T = any>(
    endpoint: string,
    data?: any,
    options?: Omit<RequestOptions, 'method' | 'body'>
  ): Promise<ResponseData<T>> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * PATCH request
   */
  async patch<T = any>(
    endpoint: string,
    data?: any,
    options?: Omit<RequestOptions, 'method' | 'body'>
  ): Promise<ResponseData<T>> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * DELETE request
   */
  async delete<T = any>(
    endpoint: string,
    options?: Omit<RequestOptions, 'method' | 'body'>
  ): Promise<ResponseData<T>> {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' });
  }
}
