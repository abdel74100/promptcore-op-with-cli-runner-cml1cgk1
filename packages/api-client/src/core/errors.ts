/**
 * Custom error classes for API client
 */

export interface ApiErrorDetails {
  message: string;
  statusCode?: number;
  error?: string;
  details?: any;
  timestamp?: string;
  path?: string;
}

/**
 * Base API error class
 */
export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly details?: any;
  public readonly timestamp?: string;
  public readonly path?: string;

  constructor(
    message: string,
    statusCode: number = 500,
    details?: any,
    timestamp?: string,
    path?: string
  ) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
    this.timestamp = timestamp;
    this.path = path;

    Object.setPrototypeOf(this, ApiError.prototype);
  }

  toJSON(): ApiErrorDetails {
    return {
      message: this.message,
      statusCode: this.statusCode,
      error: this.name,
      details: this.details,
      timestamp: this.timestamp,
      path: this.path,
    };
  }
}

/**
 * Network error (no response from server)
 */
export class NetworkError extends ApiError {
  constructor(message: string = 'Network error occurred', details?: any) {
    super(message, 0, details);
    this.name = 'NetworkError';
    Object.setPrototypeOf(this, NetworkError.prototype);
  }
}

/**
 * Bad request error (400)
 */
export class BadRequestError extends ApiError {
  constructor(message: string = 'Bad request', details?: any) {
    super(message, 400, details);
    this.name = 'BadRequestError';
    Object.setPrototypeOf(this, BadRequestError.prototype);
  }
}

/**
 * Unauthorized/Authentication error (401)
 */
export class UnauthorizedError extends ApiError {
  constructor(message: string = 'Unauthorized', details?: any) {
    super(message, 401, details);
    this.name = 'UnauthorizedError';
    Object.setPrototypeOf(this, UnauthorizedError.prototype);
  }
}

/**
 * Authentication error (alias for UnauthorizedError)
 */
export class AuthenticationError extends UnauthorizedError {
  constructor(message: string = 'Authentication required', details?: any) {
    super(message, details);
    this.name = 'AuthenticationError';
    Object.setPrototypeOf(this, AuthenticationError.prototype);
  }
}

/**
 * Forbidden error (403)
 */
export class ForbiddenError extends ApiError {
  constructor(message: string = 'Forbidden', details?: any) {
    super(message, 403, details);
    this.name = 'ForbiddenError';
    Object.setPrototypeOf(this, ForbiddenError.prototype);
  }
}

/**
 * Not found error (404)
 */
export class NotFoundError extends ApiError {
  constructor(message: string = 'Resource not found', details?: any) {
    super(message, 404, details);
    this.name = 'NotFoundError';
    Object.setPrototypeOf(this, NotFoundError.prototype);
  }
}

/**
 * Conflict error (409)
 */
export class ConflictError extends ApiError {
  constructor(message: string = 'Conflict', details?: any) {
    super(message, 409, details);
    this.name = 'ConflictError';
    Object.setPrototypeOf(this, ConflictError.prototype);
  }
}

/**
 * Validation error (422)
 */
export class ValidationError extends ApiError {
  constructor(message: string = 'Validation failed', details?: any) {
    super(message, 422, details);
    this.name = 'ValidationError';
    Object.setPrototypeOf(this, ValidationError.prototype);
  }
}

/**
 * Too many requests error (429)
 */
export class TooManyRequestsError extends ApiError {
  constructor(message: string = 'Too many requests', details?: any) {
    super(message, 429, details);
    this.name = 'TooManyRequestsError';
    Object.setPrototypeOf(this, TooManyRequestsError.prototype);
  }
}

/**
 * Internal server error (500)
 */
export class InternalServerError extends ApiError {
  constructor(message: string = 'Internal server error', details?: any) {
    super(message, 500, details);
    this.name = 'InternalServerError';
    Object.setPrototypeOf(this, InternalServerError.prototype);
  }
}

/**
 * Service unavailable error (503)
 */
export class ServiceUnavailableError extends ApiError {
  constructor(message: string = 'Service unavailable', details?: any) {
    super(message, 503, details);
    this.name = 'ServiceUnavailableError';
    Object.setPrototypeOf(this, ServiceUnavailableError.prototype);
  }
}

/**
 * Create appropriate error instance based on status code
 */
export function createErrorFromResponse(
  statusCode: number,
  message: string,
  details?: any
): ApiError {
  switch (statusCode) {
    case 400:
      return new BadRequestError(message, details);
    case 401:
      return new UnauthorizedError(message, details);
    case 403:
      return new ForbiddenError(message, details);
    case 404:
      return new NotFoundError(message, details);
    case 409:
      return new ConflictError(message, details);
    case 422:
      return new ValidationError(message, details);
    case 429:
      return new TooManyRequestsError(message, details);
    case 503:
      return new ServiceUnavailableError(message, details);
    case 500:
    default:
      return new InternalServerError(message, details);
  }
}
