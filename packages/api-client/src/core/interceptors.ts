/**
 * Interceptor types for API client
 */

export interface RequestConfig {
  url: string;
  method: string;
  headers?: Record<string, string>;
  body?: BodyInit | null;
}

export interface ResponseData<T = any> {
  data: T;
  status: number;
  statusText: string;
  headers: Record<string, string>;
}

export interface RequestInterceptor {
  onRequest?: (config: RequestInit & { url: string }) => RequestInit & { url: string } | Promise<RequestInit & { url: string }>;
  onRequestError?: (error: Error) => void | Promise<void>;
}

export interface ResponseInterceptor {
  onResponse?: (response: Response) => Response | Promise<Response>;
  onResponseError?: (error: Error) => void | Promise<void>;
}

export interface Interceptor {
  onRequest?: (config: RequestConfig) => RequestConfig | Promise<RequestConfig>;
  onResponse?: <T>(response: ResponseData<T>) => ResponseData<T> | Promise<ResponseData<T>>;
  onError?: (error: any) => any | Promise<any>;
}

export class InterceptorManager<T> {
  private interceptors: T[] = [];

  use(interceptor: T): number {
    this.interceptors.push(interceptor);
    return this.interceptors.length - 1;
  }

  eject(id: number): void {
    if (this.interceptors[id]) {
      this.interceptors.splice(id, 1);
    }
  }

  forEach(fn: (interceptor: T) => void): void {
    this.interceptors.forEach(fn);
  }

  clear(): void {
    this.interceptors = [];
  }
}
