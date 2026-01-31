import { HttpStatus } from '@nestjs/common';
import { ErrorCode } from '../constants';

/**
 * Utility functions for error handling
 */

/**
 * Get HTTP status code from error code
 */
export function getStatusCodeFromErrorCode(errorCode: ErrorCode): HttpStatus {
  const statusMap: Partial<Record<ErrorCode, HttpStatus>> = {
    // 400 Bad Request
    [ErrorCode.BAD_REQUEST]: HttpStatus.BAD_REQUEST,
    [ErrorCode.VALIDATION_ERROR]: HttpStatus.BAD_REQUEST,
    [ErrorCode.INVALID_OPERATION]: HttpStatus.BAD_REQUEST,
    [ErrorCode.INVALID_CART_QUANTITY]: HttpStatus.BAD_REQUEST,
    [ErrorCode.INVALID_SEARCH_QUERY]: HttpStatus.BAD_REQUEST,

    // 401 Unauthorized
    [ErrorCode.UNAUTHORIZED]: HttpStatus.UNAUTHORIZED,
    [ErrorCode.INVALID_TOKEN]: HttpStatus.UNAUTHORIZED,
    [ErrorCode.TOKEN_EXPIRED]: HttpStatus.UNAUTHORIZED,
    [ErrorCode.INVALID_CREDENTIALS]: HttpStatus.UNAUTHORIZED,
    [ErrorCode.SESSION_EXPIRED]: HttpStatus.UNAUTHORIZED,

    // 403 Forbidden
    [ErrorCode.FORBIDDEN]: HttpStatus.FORBIDDEN,
    [ErrorCode.INSUFFICIENT_PERMISSIONS]: HttpStatus.FORBIDDEN,
    [ErrorCode.ACCOUNT_DISABLED]: HttpStatus.FORBIDDEN,
    [ErrorCode.EMAIL_NOT_VERIFIED]: HttpStatus.FORBIDDEN,
    [ErrorCode.VENDOR_NOT_VERIFIED]: HttpStatus.FORBIDDEN,
    [ErrorCode.VENDOR_SUSPENDED]: HttpStatus.FORBIDDEN,

    // 404 Not Found
    [ErrorCode.NOT_FOUND]: HttpStatus.NOT_FOUND,
    [ErrorCode.RESOURCE_NOT_FOUND]: HttpStatus.NOT_FOUND,
    [ErrorCode.USER_NOT_FOUND]: HttpStatus.NOT_FOUND,
    [ErrorCode.VENDOR_NOT_FOUND]: HttpStatus.NOT_FOUND,
    [ErrorCode.PRODUCT_NOT_FOUND]: HttpStatus.NOT_FOUND,
    [ErrorCode.CATEGORY_NOT_FOUND]: HttpStatus.NOT_FOUND,
    [ErrorCode.CART_NOT_FOUND]: HttpStatus.NOT_FOUND,
    [ErrorCode.CART_ITEM_NOT_FOUND]: HttpStatus.NOT_FOUND,
    [ErrorCode.ORDER_NOT_FOUND]: HttpStatus.NOT_FOUND,
    [ErrorCode.RECORD_NOT_FOUND]: HttpStatus.NOT_FOUND,
    [ErrorCode.FILE_NOT_FOUND]: HttpStatus.NOT_FOUND,

    // 409 Conflict
    [ErrorCode.CONFLICT]: HttpStatus.CONFLICT,
    [ErrorCode.USER_ALREADY_EXISTS]: HttpStatus.CONFLICT,
    [ErrorCode.VENDOR_ALREADY_EXISTS]: HttpStatus.CONFLICT,
    [ErrorCode.PRODUCT_ALREADY_EXISTS]: HttpStatus.CONFLICT,
    [ErrorCode.CATEGORY_ALREADY_EXISTS]: HttpStatus.CONFLICT,
    [ErrorCode.RESOURCE_ALREADY_EXISTS]: HttpStatus.CONFLICT,
    [ErrorCode.DUPLICATE_RECORD]: HttpStatus.CONFLICT,
    [ErrorCode.UNIQUE_CONSTRAINT_VIOLATION]: HttpStatus.CONFLICT,
    [ErrorCode.INSUFFICIENT_INVENTORY]: HttpStatus.CONFLICT,
    [ErrorCode.PRODUCT_OUT_OF_STOCK]: HttpStatus.CONFLICT,

    // 402 Payment Required
    [ErrorCode.PAYMENT_REQUIRED]: HttpStatus.PAYMENT_REQUIRED,
    [ErrorCode.INSUFFICIENT_FUNDS]: HttpStatus.PAYMENT_REQUIRED,

    // 422 Unprocessable Entity
    [ErrorCode.BUSINESS_RULE_VIOLATION]: HttpStatus.UNPROCESSABLE_ENTITY,
    [ErrorCode.INVALID_ORDER_STATUS]: HttpStatus.UNPROCESSABLE_ENTITY,
    [ErrorCode.INVALID_ORDER_TRANSITION]: HttpStatus.UNPROCESSABLE_ENTITY,
    [ErrorCode.ORDER_CANNOT_BE_CANCELLED]: HttpStatus.UNPROCESSABLE_ENTITY,
    [ErrorCode.INVALID_PRODUCT_STATUS]: HttpStatus.UNPROCESSABLE_ENTITY,
    [ErrorCode.INVALID_USER_STATUS]: HttpStatus.UNPROCESSABLE_ENTITY,
    [ErrorCode.INVALID_VENDOR_STATUS]: HttpStatus.UNPROCESSABLE_ENTITY,

    // 429 Too Many Requests
    [ErrorCode.RATE_LIMIT_EXCEEDED]: HttpStatus.TOO_MANY_REQUESTS,
    [ErrorCode.TOO_MANY_REQUESTS]: HttpStatus.TOO_MANY_REQUESTS,

    // 413 Payload Too Large
    [ErrorCode.FILE_TOO_LARGE]: HttpStatus.PAYLOAD_TOO_LARGE,

    // 415 Unsupported Media Type
    [ErrorCode.INVALID_FILE_TYPE]: HttpStatus.UNSUPPORTED_MEDIA_TYPE,

    // 408 Request Timeout
    [ErrorCode.DATABASE_TIMEOUT]: HttpStatus.REQUEST_TIMEOUT,

    // 500 Internal Server Error
    [ErrorCode.INTERNAL_SERVER_ERROR]: HttpStatus.INTERNAL_SERVER_ERROR,
    [ErrorCode.UNKNOWN_ERROR]: HttpStatus.INTERNAL_SERVER_ERROR,
    [ErrorCode.DATABASE_ERROR]: HttpStatus.INTERNAL_SERVER_ERROR,
    [ErrorCode.DATABASE_CONNECTION_ERROR]: HttpStatus.INTERNAL_SERVER_ERROR,

    // 502 Bad Gateway
    [ErrorCode.EXTERNAL_SERVICE_ERROR]: HttpStatus.BAD_GATEWAY,
    [ErrorCode.EMAIL_SERVICE_ERROR]: HttpStatus.BAD_GATEWAY,
    [ErrorCode.STORAGE_SERVICE_ERROR]: HttpStatus.BAD_GATEWAY,
    [ErrorCode.SEARCH_SERVICE_ERROR]: HttpStatus.BAD_GATEWAY,
    [ErrorCode.SMS_SERVICE_ERROR]: HttpStatus.BAD_GATEWAY,
    [ErrorCode.STRIPE_ERROR]: HttpStatus.BAD_GATEWAY,

    // 503 Service Unavailable
    [ErrorCode.PAYMENT_PROCESSING_ERROR]: HttpStatus.SERVICE_UNAVAILABLE,
  };

  return statusMap[errorCode] || HttpStatus.INTERNAL_SERVER_ERROR;
}

/**
 * Check if error is a client error (4xx)
 */
export function isClientError(statusCode: number): boolean {
  return statusCode >= 400 && statusCode < 500;
}

/**
 * Check if error is a server error (5xx)
 */
export function isServerError(statusCode: number): boolean {
  return statusCode >= 500 && statusCode < 600;
}

/**
 * Sanitize error message for production
 * Removes sensitive information from error messages
 */
export function sanitizeErrorMessage(
  message: string,
  isProduction: boolean,
): string {
  if (!isProduction) {
    return message;
  }

  // Remove file paths
  let sanitized = message.replace(/\/[^\s]+\.(ts|js|json)/g, '[FILE_PATH]');

  // Remove stack traces
  sanitized = sanitized.replace(/at\s+.+\(.+\)/g, '');

  // Remove potential sensitive data patterns
  sanitized = sanitized.replace(
    /\b[\w._%+-]+@[\w.-]+\.[A-Z|a-z]{2,}\b/g,
    '[EMAIL]',
  );
  sanitized = sanitized.replace(/\b\d{16}\b/g, '[CARD_NUMBER]');
  sanitized = sanitized.replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[SSN]');

  return sanitized.trim();
}

/**
 * Format error for logging
 */
export function formatErrorForLogging(error: Error): Record<string, any> {
  return {
    name: error.name,
    message: error.message,
    stack: error.stack,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Check if error should be reported to external service
 */
export function shouldReportError(statusCode: number): boolean {
  // Report all server errors (5xx) and some client errors
  return (
    isServerError(statusCode) ||
    statusCode === HttpStatus.UNAUTHORIZED ||
    statusCode === HttpStatus.PAYMENT_REQUIRED
  );
}

/**
 * Extract error message from unknown error type
 */
export function extractErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return String((error as any).message);
  }
  return 'Unknown error occurred';
}

/**
 * Create error response object
 */
export function createErrorResponse(options: {
  statusCode: number;
  errorCode: string;
  message: string | string[];
  path: string;
  method: string;
  requestId?: string;
  details?: any;
  errors?: any[];
  debug?: any;
}): Record<string, any> {
  const response: Record<string, any> = {
    statusCode: options.statusCode,
    errorCode: options.errorCode,
    message: options.message,
    timestamp: new Date().toISOString(),
    path: options.path,
    method: options.method,
  };

  if (options.requestId) {
    response.requestId = options.requestId;
  }

  if (options.details) {
    response.details = options.details;
  }

  if (options.errors) {
    response.errors = options.errors;
  }

  if (options.debug && process.env.NODE_ENV !== 'production') {
    response.debug = options.debug;
  }

  return response;
}
