import { Request, Response, NextFunction } from 'express';
import { ErrorResponse } from '../types';
import { 
  AppError, 
  ValidationError, 
  NotFoundError, 
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
  BadRequestError,
  InternalServerError,
  ServiceUnavailableError,
  TooManyRequestsError
} from '../types/errors';
import config from '../config';
import logger from '../utils/logger';

/**
 * Custom error class for application-specific errors
 * @deprecated Use specific error classes from types/errors instead
 */
export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public code?: string,
    public details?: any
  ) {
    super(message);
    this.name = 'AppError';
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/**
 * Determines if an error is operational (expected) or programming error
 */
const isOperationalError = (error: Error): boolean => {
  if (error instanceof AppError) return true;
  if (error.name === 'ValidationError') return true;
  if (error.name === 'CastError') return true;
  if (error.name === 'JsonWebTokenError') return true;
  if (error.name === 'TokenExpiredError') return true;
  return false;
};

/**
 * Handles database-specific errors
 */
const handleDatabaseError = (err: any): AppError => {
  // Prisma errors
  if (err.code === 'P2002') {
    const field = err.meta?.target?.[0] || 'field';
    return new ConflictError(`A record with this ${field} already exists`);
  }
  
  if (err.code === 'P2025') {
    return new NotFoundError('Record not found');
  }

  if (err.code === 'P2003') {
    return new BadRequestError('Foreign key constraint failed');
  }

  if (err.code === 'P2014') {
    return new BadRequestError('Invalid relation');
  }

  // Generic database error
  return new InternalServerError('Database operation failed');
};

/**
 * Handles validation errors
 */
const handleValidationError = (err: any): ValidationError => {
  const errors: Record<string, string[]> = {};
  
  if (err.errors) {
    Object.keys(err.errors).forEach((key) => {
      errors[key] = [err.errors[key].message];
    });
  }

  return new ValidationError('Validation failed', errors);
};

/**
 * Handles JWT errors
 */
const handleJWTError = (err: Error): UnauthorizedError => {
  if (err.name === 'TokenExpiredError') {
    return new UnauthorizedError('Token has expired');
  }
  return new UnauthorizedError('Invalid token');
};

/**
 * Logs error with appropriate level
 */
const logError = (err: Error, req: Request): void => {
  const errorLog = {
    message: err.message,
    stack: err.stack,
    name: err.name,
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userAgent: req.get('user-agent'),
    timestamp: new Date().toISOString(),
  };

  if (err instanceof AppError && err.statusCode < 500) {
    logger.warn('Client error occurred', errorLog);
  } else {
    logger.error('Server error occurred', errorLog);
  }
};

/**
 * Formats error response based on error type
 */
const formatErrorResponse = (err: Error | AppError): ErrorResponse => {
  // Handle specific error types
  if (err instanceof ValidationError) {
    return {
      status: 'error',
      message: err.message,
      code: err.code,
      errors: err.errors,
    };
  }

  if (err instanceof AppError) {
    return {
      status: 'error',
      message: err.message,
      code: err.code,
      details: err.details,
    };
  }

  // Handle system errors in production
  if (config.isProduction && !isOperationalError(err)) {
    return {
      status: 'error',
      message: 'An unexpected error occurred',
      code: 'INTERNAL_SERVER_ERROR',
    };
  }

  // Development/staging error response
  return {
    status: 'error',
    message: err.message,
    code: 'INTERNAL_SERVER_ERROR',
    ...(config.isDevelopment && { stack: err.stack }),
  };
};

/**
 * Main error handler middleware
 * Must be the last middleware in the chain
 */
export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  let error = err;

  // Log the error
  logError(error, req);

  // Transform specific error types
  if (err.name === 'PrismaClientKnownRequestError' || err.name === 'PrismaClientValidationError') {
    error = handleDatabaseError(err);
  } else if (err.name === 'ValidationError') {
    error = handleValidationError(err);
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    error = handleJWTError(err);
  } else if (err.name === 'SyntaxError' && 'body' in err) {
    error = new BadRequestError('Invalid JSON in request body');
  }

  // Determine status code
  let statusCode = 500;
  if (error instanceof AppError) {
    statusCode = error.statusCode;
  }

  // Format and send error response
  const errorResponse = formatErrorResponse(error);
  res.status(statusCode).json(errorResponse);
};

/**
 * Async handler wrapper to catch errors in async route handlers
 * Eliminates the need for try-catch blocks in every route
 */
export const asyncHandler = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Not found handler for undefined routes
 */
export const notFoundHandler = (req: Request, _res: Response, next: NextFunction): void => {
  next(new NotFoundError(`Route ${req.method} ${req.path} not found`));
};

/**
 * Handle unhandled promise rejections
 */
export const handleUnhandledRejection = (): void => {
  process.on('unhandledRejection', (reason: Error) => {
    logger.error('Unhandled Promise Rejection', {
      message: reason.message,
      stack: reason.stack,
    });
    
    // In production, might want to crash the process
    if (config.isProduction) {
      process.exit(1);
    }
  });
};

/**
 * Handle uncaught exceptions
 */
export const handleUncaughtException = (): void => {
  process.on('uncaughtException', (error: Error) => {
    logger.error('Uncaught Exception', {
      message: error.message,
      stack: error.stack,
    });
    
    // Always exit on uncaught exception
    process.exit(1);
  });
};
