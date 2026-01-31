import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Base domain exception for business logic errors
 */
export class DomainException extends HttpException {
  constructor(
    message: string,
    statusCode: HttpStatus = HttpStatus.BAD_REQUEST,
    public readonly errorCode?: string,
    public readonly metadata?: Record<string, any>,
  ) {
    super(
      {
        message,
        errorCode,
        metadata,
      },
      statusCode,
    );
  }
}

/**
 * Resource not found exception
 */
export class ResourceNotFoundException extends DomainException {
  constructor(resource: string, identifier?: string | number) {
    const message = identifier
      ? `${resource} with identifier '${identifier}' not found`
      : `${resource} not found`;
    
    super(message, HttpStatus.NOT_FOUND, 'RESOURCE_NOT_FOUND', {
      resource,
      identifier,
    });
  }
}

/**
 * Business rule validation exception
 */
export class BusinessRuleViolationException extends DomainException {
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
 * Insufficient permissions exception
 */
export class InsufficientPermissionsException extends DomainException {
  constructor(requiredPermission?: string) {
    const message = requiredPermission
      ? `Insufficient permissions. Required: ${requiredPermission}`
      : 'Insufficient permissions to perform this action';
    
    super(message, HttpStatus.FORBIDDEN, 'INSUFFICIENT_PERMISSIONS', {
      requiredPermission,
    });
  }
}

/**
 * Resource already exists exception
 */
export class ResourceAlreadyExistsException extends DomainException {
  constructor(resource: string, field: string, value: string) {
    super(
      `${resource} with ${field} '${value}' already exists`,
      HttpStatus.CONFLICT,
      'RESOURCE_ALREADY_EXISTS',
      { resource, field, value },
    );
  }
}

/**
 * Invalid operation exception
 */
export class InvalidOperationException extends DomainException {
  constructor(operation: string, reason: string) {
    super(
      `Cannot perform operation '${operation}': ${reason}`,
      HttpStatus.BAD_REQUEST,
      'INVALID_OPERATION',
      { operation, reason },
    );
  }
}

/**
 * External service exception
 */
export class ExternalServiceException extends DomainException {
  constructor(service: string, error: string, originalError?: Error) {
    super(
      `External service error from ${service}: ${error}`,
      HttpStatus.BAD_GATEWAY,
      'EXTERNAL_SERVICE_ERROR',
      {
        service,
        error,
        originalError: originalError?.message,
      },
    );
  }
}

/**
 * Rate limit exceeded exception
 */
export class RateLimitExceededException extends DomainException {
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
 * Payment processing exception
 */
export class PaymentProcessingException extends DomainException {
  constructor(reason: string, metadata?: Record<string, any>) {
    super(
      `Payment processing failed: ${reason}`,
      HttpStatus.PAYMENT_REQUIRED,
      'PAYMENT_PROCESSING_ERROR',
      metadata,
    );
  }
}

/**
 * Inventory exception
 */
export class InsufficientInventoryException extends DomainException {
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
 * Order status exception
 */
export class InvalidOrderStatusException extends DomainException {
  constructor(
    currentStatus: string,
    requestedStatus: string,
    allowedTransitions?: string[],
  ) {
    const message = allowedTransitions
      ? `Cannot transition order from '${currentStatus}' to '${requestedStatus}'. Allowed transitions: ${allowedTransitions.join(', ')}`
      : `Invalid order status transition from '${currentStatus}' to '${requestedStatus}'`;
    
    super(message, HttpStatus.BAD_REQUEST, 'INVALID_ORDER_STATUS', {
      currentStatus,
      requestedStatus,
      allowedTransitions,
    });
  }
}

/**
 * Vendor verification exception
 */
export class VendorNotVerifiedException extends DomainException {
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
export class FileUploadException extends DomainException {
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
 * Validation exception with field-level errors
 */
export class ValidationException extends DomainException {
  constructor(errors: Array<{ field: string; message: string; value?: any }>) {
    super(
      'Validation failed',
      HttpStatus.BAD_REQUEST,
      'VALIDATION_ERROR',
      { errors },
    );
  }
}
