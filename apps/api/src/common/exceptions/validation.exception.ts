import { HttpStatus } from '@nestjs/common';
import { BaseException } from './base.exception';

/**
 * Validation exception for input validation errors
 */
export class ValidationException extends BaseException {
  constructor(
    message: string,
    public readonly errors: Record<string, string[]>,
    errorCode = 'VALIDATION_ERROR',
  ) {
    super(
      message,
      HttpStatus.BAD_REQUEST,
      errorCode,
      errors,
    );
  }
}

/**
 * Business rule validation exception
 */
export class BusinessRuleException extends BaseException {
  constructor(
    message: string,
    errorCode = 'BUSINESS_RULE_VIOLATION',
    details?: any,
  ) {
    super(
      message,
      HttpStatus.UNPROCESSABLE_ENTITY,
      errorCode,
      details,
    );
  }
}

/**
 * Resource not found exception
 */
export class ResourceNotFoundException extends BaseException {
  constructor(
    resourceType: string,
    identifier: string | number,
    errorCode = 'RESOURCE_NOT_FOUND',
  ) {
    super(
      `${resourceType} with identifier '${identifier}' not found`,
      HttpStatus.NOT_FOUND,
      errorCode,
      { resourceType, identifier },
    );
  }
}

/**
 * Duplicate resource exception
 */
export class DuplicateResourceException extends BaseException {
  constructor(
    resourceType: string,
    field: string,
    value: string,
    errorCode = 'DUPLICATE_RESOURCE',
  ) {
    super(
      `${resourceType} with ${field} '${value}' already exists`,
      HttpStatus.CONFLICT,
      errorCode,
      { resourceType, field, value },
    );
  }
}

/**
 * Invalid operation exception
 */
export class InvalidOperationException extends BaseException {
  constructor(
    operation: string,
    reason: string,
    errorCode = 'INVALID_OPERATION',
  ) {
    super(
      `Cannot perform operation '${operation}': ${reason}`,
      HttpStatus.BAD_REQUEST,
      errorCode,
      { operation, reason },
    );
  }
}
