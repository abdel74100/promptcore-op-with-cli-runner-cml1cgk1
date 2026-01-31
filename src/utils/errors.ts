import { 
  AppError, 
  ValidationError, 
  NotFoundError, 
  UnauthorizedError, 
  ForbiddenError, 
  ConflictError, 
  BadRequestError,
  DatabaseError,
  ExternalServiceError
} from '../types/errors';

/**
 * Creates a custom application error
 */
export const createError = (
  statusCode: number,
  message: string,
  code?: string,
  details?: any
): AppError => {
  return new AppError(statusCode, message, code, details);
};

/**
 * Creates a validation error (400)
 */
export const validationError = (
  message: string = 'Validation failed',
  errors?: any
): ValidationError => {
  return new ValidationError(message, errors);
};

/**
 * Creates a not found error (404)
 */
export const notFoundError = (
  resource: string = 'Resource'
): NotFoundError => {
  return new NotFoundError(`${resource} not found`);
};

/**
 * Creates an unauthorized error (401)
 */
export const unauthorizedError = (
  message: string = 'Unauthorized access'
): UnauthorizedError => {
  return new UnauthorizedError(message);
};

/**
 * Creates a forbidden error (403)
 */
export const forbiddenError = (
  message: string = 'Access forbidden'
): ForbiddenError => {
  return new ForbiddenError(message);
};

/**
 * Creates a conflict error (409)
 */
export const conflictError = (
  message: string = 'Resource already exists'
): ConflictError => {
  return new ConflictError(message);
};

/**
 * Creates a bad request error (400)
 */
export const badRequestError = (
  message: string = 'Bad request'
): BadRequestError => {
  return new BadRequestError(message);
};

/**
 * Creates a database error (500)
 */
export const databaseError = (
  message: string = 'Database operation failed',
  originalError?: Error
): DatabaseError => {
  return new DatabaseError(message, originalError);
};

/**
 * Creates an external service error (502)
 */
export const externalServiceError = (
  service: string,
  message?: string,
  originalError?: Error
): ExternalServiceError => {
  return new ExternalServiceError(service, message, originalError);
};

/**
 * Checks if error is operational (known/expected error)
 */
export const isOperationalError = (error: Error): boolean => {
  if (error instanceof AppError) {
    return error.isOperational;
  }
  return false;
};

/**
 * Extract error message from various error types
 */
export const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'An unknown error occurred';
};

/**
 * Extract error stack trace safely
 */
export const getErrorStack = (error: unknown): string | undefined => {
  if (error instanceof Error) {
    return error.stack;
  }
  return undefined;
};
