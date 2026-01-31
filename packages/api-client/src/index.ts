/**
 * @ecommerce/api-client
 * 
 * Typed API client for e-commerce platform
 */

// Core exports
export { ApiClient } from './core/client';
export type { ApiClientConfig, RequestOptions } from './core/client';

// Error exports
export {
  ApiError,
  NetworkError,
  BadRequestError,
  UnauthorizedError,
  AuthenticationError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  ValidationError,
  TooManyRequestsError,
  InternalServerError,
  ServiceUnavailableError,
  createErrorFromResponse,
} from './core/errors';
export type { ApiErrorDetails } from './core/errors';

// Interceptor exports
export {
  InterceptorManager,
} from './core/interceptors';
export type {
  RequestInterceptor,
  ResponseInterceptor,
  Interceptor,
  RequestConfig,
  ResponseData,
} from './core/interceptors';
