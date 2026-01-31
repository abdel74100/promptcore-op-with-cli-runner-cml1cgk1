import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Base Business Exception
 * 
 * All custom business logic exceptions should extend from this class
 */
export class BaseBusinessException extends HttpException {
  public readonly errorCode: string;
  public readonly details?: any;
  public readonly metadata?: Record<string, any>;
  public readonly timestamp: string;

  constructor(
    message: string,
    statusCode: HttpStatus,
    errorCode: string,
    details?: any,
    metadata?: Record<string, any>,
  ) {
    super(
      {
        statusCode,
        errorCode,
        message,
        details,
        metadata,
        timestamp: new Date().toISOString(),
      },
      statusCode,
    );
    
    this.errorCode = errorCode;
    this.details = details;
    this.metadata = metadata;
    this.timestamp = new Date().toISOString();
    this.name = this.constructor.name;

    Object.setPrototypeOf(this, new.target.prototype);
  }

  toJSON() {
    return {
      statusCode: this.getStatus(),
      errorCode: this.errorCode,
      message: this.message,
      details: this.details,
      metadata: this.metadata,
      timestamp: this.timestamp,
    };
  }
}

/**
 * Resource not found exception
 */
export class ResourceNotFoundException extends BaseBusinessException {
  constructor(resource: string, identifier?: string | number) {
    const message = identifier
      ? `${resource} with identifier '${identifier}' not found`
      : `${resource} not found`;
    
    super(
      message,
      HttpStatus.NOT_FOUND,
      'RESOURCE_NOT_FOUND',
      { resource, identifier },
    );
  }
}

/**
 * Business rule validation exception
 */
export class BusinessValidationException extends BaseBusinessException {
  constructor(rule: string, details?: Record<string, any>) {
    super(
      `Business rule violation: ${rule}`,
      HttpStatus.UNPROCESSABLE_ENTITY,
      'BUSINESS_RULE_VIOLATION',
      { rule, ...details },
    );
  }
}

/**
 * Unauthorized access exception
 */
export class UnauthorizedAccessException extends BaseBusinessException {
  constructor(reason?: string) {
    super(
      reason || 'Unauthorized access',
      HttpStatus.UNAUTHORIZED,
      'UNAUTHORIZED',
      { reason },
    );
  }
}

/**
 * Forbidden access exception
 */
export class ForbiddenAccessException extends BaseBusinessException {
  constructor(resource?: string, action?: string) {
    const message = resource && action
      ? `Access forbidden: Cannot ${action} ${resource}`
      : 'Access forbidden';
    
    super(
      message,
      HttpStatus.FORBIDDEN,
      'FORBIDDEN',
      { resource, action },
    );
  }
}

/**
 * Conflict exception
 */
export class ConflictException extends BaseBusinessException {
  constructor(message: string, details?: Record<string, any>) {
    super(
      message,
      HttpStatus.CONFLICT,
      'CONFLICT',
      details,
    );
  }
}

/**
 * Rate limit exception
 */
export class RateLimitException extends BaseBusinessException {
  constructor(limit: number, window: string, retryAfter?: number) {
    super(
      `Rate limit exceeded. Maximum ${limit} requests per ${window}`,
      HttpStatus.TOO_MANY_REQUESTS,
      'RATE_LIMIT_EXCEEDED',
      { limit, window, retryAfter },
    );
  }
}

/**
 * Service unavailable exception
 */
export class ServiceUnavailableException extends BaseBusinessException {
  constructor(service: string, reason?: string) {
    const message = reason
      ? `Service ${service} is unavailable: ${reason}`
      : `Service ${service} is unavailable`;
    
    super(
      message,
      HttpStatus.SERVICE_UNAVAILABLE,
      'SERVICE_UNAVAILABLE',
      { service, reason },
    );
  }
}

/**
 * Payment processing exception
 */
export class PaymentProcessingException extends BaseBusinessException {
  constructor(reason: string, metadata?: Record<string, any>) {
    super(
      `Payment processing failed: ${reason}`,
      HttpStatus.PAYMENT_REQUIRED,
      'PAYMENT_PROCESSING_ERROR',
      { reason },
      metadata,
    );
  }
}

/**
 * Insufficient inventory exception
 */
export class InsufficientInventoryException extends BaseBusinessException {
  constructor(
    productId: string,
    requested: number,
    available: number,
  ) {
    super(
      `Insufficient inventory. Requested: ${requested}, Available: ${available}`,
      HttpStatus.CONFLICT,
      'INSUFFICIENT_INVENTORY',
      { productId, requested, available },
    );
  }
}

/**
 * Invalid order status transition exception
 */
export class InvalidOrderStatusException extends BaseBusinessException {
  constructor(
    currentStatus: string,
    requestedStatus: string,
    allowedTransitions?: string[],
  ) {
    const message = allowedTransitions
      ? `Cannot transition order from '${currentStatus}' to '${requestedStatus}'. Allowed transitions: ${allowedTransitions.join(', ')}`
      : `Invalid order status transition from '${currentStatus}' to '${requestedStatus}'`;
    
    super(
      message,
      HttpStatus.BAD_REQUEST,
      'INVALID_ORDER_STATUS',
      { currentStatus, requestedStatus, allowedTransitions },
    );
  }
}

/**
 * Vendor not verified exception
 */
export class VendorNotVerifiedException extends BaseBusinessException {
  constructor(vendorId: string) {
    super(
      'Vendor account is not verified. Please complete verification process',
      HttpStatus.FORBIDDEN,
      'VENDOR_NOT_VERIFIED',
      { vendorId },
    );
  }
}

/**
 * File upload exception
 */
export class FileUploadException extends BaseBusinessException {
  constructor(reason: string, filename?: string) {
    super(
      `File upload failed: ${reason}`,
      HttpStatus.BAD_REQUEST,
      'FILE_UPLOAD_ERROR',
      { reason, filename },
    );
  }
}

/**
 * External service exception
 */
export class ExternalServiceException extends BaseBusinessException {
  constructor(service: string, error: string, originalError?: Error) {
    super(
      `External service error from ${service}: ${error}`,
      HttpStatus.BAD_GATEWAY,
      'EXTERNAL_SERVICE_ERROR',
      {
        service,
        error,
        originalError: originalError?.message,
        stack: process.env.NODE_ENV !== 'production' ? originalError?.stack : undefined,
      },
    );
  }
}
