import { HttpStatus } from '@nestjs/common';
import { ErrorCode } from '../constants';

/**
 * Error Response Builder
 * 
 * Utility class for building consistent error responses
 */
export class ErrorResponseBuilder {
  private statusCode: number;
  private errorCode: string;
  private message: string | string[];
  private path: string;
  private method: string;
  private requestId?: string;
  private details?: any;
  private errors?: any[];
  private metadata?: Record<string, any>;
  private debug?: any;

  constructor(statusCode: number, errorCode: string, message: string | string[]) {
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.message = message;
    this.path = '';
    this.method = '';
  }

  withPath(path: string): this {
    this.path = path;
    return this;
  }

  withMethod(method: string): this {
    this.method = method;
    return this;
  }

  withRequestId(requestId: string): this {
    this.requestId = requestId;
    return this;
  }

  withDetails(details: any): this {
    this.details = details;
    return this;
  }

  withErrors(errors: any[]): this {
    this.errors = errors;
    return this;
  }

  withMetadata(metadata: Record<string, any>): this {
    this.metadata = metadata;
    return this;
  }

  withDebug(debug: any): this {
    if (process.env.NODE_ENV !== 'production') {
      this.debug = debug;
    }
    return this;
  }

  build(): Record<string, any> {
    const response: Record<string, any> = {
      statusCode: this.statusCode,
      errorCode: this.errorCode,
      message: this.message,
      timestamp: new Date().toISOString(),
      path: this.path,
      method: this.method,
    };

    if (this.requestId) {
      response.requestId = this.requestId;
    }

    if (this.details) {
      response.details = this.details;
    }

    if (this.errors && this.errors.length > 0) {
      response.errors = this.errors;
    }

    if (this.metadata) {
      response.metadata = this.metadata;
    }

    if (this.debug) {
      response.debug = this.debug;
    }

    return response;
  }
}

/**
 * Create a standard error response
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
  metadata?: Record<string, any>;
  debug?: any;
}): Record<string, any> {
  return new ErrorResponseBuilder(options.statusCode, options.errorCode, options.message)
    .withPath(options.path)
    .withMethod(options.method)
    .withRequestId(options.requestId || '')
    .withDetails(options.details)
    .withErrors(options.errors || [])
    .withMetadata(options.metadata)
    .withDebug(options.debug)
    .build();
}

/**
 * Create validation error response
 */
export function createValidationErrorResponse(
  validationErrors: Array<{ field: string; constraints: Record<string, string> }>,
  path: string,
  method: string,
  requestId?: string,
): Record<string, any> {
  const errors = validationErrors.map((error) => ({
    field: error.field,
    errors: Object.values(error.constraints),
  }));

  return new ErrorResponseBuilder(
    HttpStatus.BAD_REQUEST,
    ErrorCode.VALIDATION_ERROR,
    'Validation failed',
  )
    .withPath(path)
    .withMethod(method)
    .withRequestId(requestId || '')
    .withErrors(errors)
    .build();
}

/**
 * Create not found error response
 */
export function createNotFoundErrorResponse(
  resource: string,
  identifier?: string | number,
  path?: string,
  method?: string,
  requestId?: string,
): Record<string, any> {
  const message = identifier
    ? `${resource} with identifier '${identifier}' not found`
    : `${resource} not found`;

  return new ErrorResponseBuilder(
    HttpStatus.NOT_FOUND,
    ErrorCode.RESOURCE_NOT_FOUND,
    message,
  )
    .withPath(path || '')
    .withMethod(method || '')
    .withRequestId(requestId || '')
    .withDetails({ resource, identifier })
    .build();
}

/**
 * Create unauthorized error response
 */
export function createUnauthorizedErrorResponse(
  reason?: string,
  path?: string,
  method?: string,
  requestId?: string,
): Record<string, any> {
  return new ErrorResponseBuilder(
    HttpStatus.UNAUTHORIZED,
    ErrorCode.UNAUTHORIZED,
    reason || 'Unauthorized access',
  )
    .withPath(path || '')
    .withMethod(method || '')
    .withRequestId(requestId || '')
    .withDetails({ reason })
    .build();
}

/**
 * Create forbidden error response
 */
export function createForbiddenErrorResponse(
  resource?: string,
  action?: string,
  path?: string,
  method?: string,
  requestId?: string,
): Record<string, any> {
  const message =
    resource && action ? `Access forbidden: Cannot ${action} ${resource}` : 'Access forbidden';

  return new ErrorResponseBuilder(HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN, message)
    .withPath(path || '')
    .withMethod(method || '')
    .withRequestId(requestId || '')
    .withDetails({ resource, action })
    .build();
}

/**
 * Create conflict error response
 */
export function createConflictErrorResponse(
  message: string,
  details?: any,
  path?: string,
  method?: string,
  requestId?: string,
): Record<string, any> {
  return new ErrorResponseBuilder(HttpStatus.CONFLICT, ErrorCode.CONFLICT, message)
    .withPath(path || '')
    .withMethod(method || '')
    .withRequestId(requestId || '')
    .withDetails(details)
    .build();
}

/**
 * Create internal server error response
 */
export function createInternalServerErrorResponse(
  error: Error,
  path?: string,
  method?: string,
  requestId?: string,
): Record<string, any> {
  const message =
    process.env.NODE_ENV === 'production'
      ? 'An unexpected error occurred'
      : error.message;

  return new ErrorResponseBuilder(
    HttpStatus.INTERNAL_SERVER_ERROR,
    ErrorCode.INTERNAL_SERVER_ERROR,
    message,
  )
    .withPath(path || '')
    .withMethod(method || '')
    .withRequestId(requestId || '')
    .withDebug({
      name: error.name,
      stack: error.stack,
    })
    .build();
}

/**
 * Create rate limit error response
 */
export function createRateLimitErrorResponse(
  limit: number,
  window: string,
  retryAfter?: number,
  path?: string,
  method?: string,
  requestId?: string,
): Record<string, any> {
  return new ErrorResponseBuilder(
    HttpStatus.TOO_MANY_REQUESTS,
    ErrorCode.RATE_LIMIT_EXCEEDED,
    `Rate limit exceeded. Maximum ${limit} requests per ${window}`,
  )
    .withPath(path || '')
    .withMethod(method || '')
    .withRequestId(requestId || '')
    .withDetails({ limit, window, retryAfter })
    .build();
}

/**
 * Format validation errors from class-validator
 */
export function formatValidationErrors(
  errors: any[],
): Array<{ field: string; errors: string[] }> {
  return errors.map((error) => ({
    field: error.property,
    errors: error.constraints ? Object.values(error.constraints) : [],
  }));
}
