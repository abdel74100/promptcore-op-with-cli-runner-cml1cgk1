// Base exceptions
export * from './base.exception';
export * from './business.exception';
export * from './domain.exception';
export * from './database.exception';

// Re-export specific exceptions for convenience
export {
  ResourceNotFoundException,
  BusinessRuleViolationException,
  InsufficientPermissionsException,
  ResourceAlreadyExistsException,
  InvalidOperationException,
  ExternalServiceException,
  RateLimitExceededException,
  PaymentProcessingException,
  InsufficientInventoryException,
  InvalidOrderStatusException,
  VendorNotVerifiedException,
  FileUploadException,
  ValidationException as DomainValidationException,
} from './domain.exception';

export {
  DatabaseException,
  RecordNotFoundException,
  DuplicateRecordException,
  ForeignKeyConstraintException,
  DatabaseConnectionException,
} from './database.exception';

export {
  ValidationException,
  BusinessRuleException,
  ResourceNotFoundException as ValidationResourceNotFoundException,
  DuplicateResourceException,
  InvalidOperationException as ValidationInvalidOperationException,
} from './validation.exception';

export {
  BaseBusinessException,
  UnauthorizedAccessException,
  ForbiddenAccessException,
  ConflictException,
  RateLimitException,
  ServiceUnavailableException,
} from './business.exception';
