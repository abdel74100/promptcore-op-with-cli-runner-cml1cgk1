import { Logger } from '@nestjs/common';
import { FastifyRequest } from 'fastify';

/**
 * Context for error logging
 */
export interface ErrorLogContext {
  requestId?: string;
  userId?: string;
  email?: string;
  ip?: string;
  userAgent?: string;
  method?: string;
  url?: string;
  statusCode?: number;
  errorCode?: string;
  duration?: number;
  [key: string]: any;
}

/**
 * Error logger utility class
 * Provides consistent error logging across the application
 */
export class ErrorLogger {
  private static instance: ErrorLogger;
  private logger: Logger;

  private constructor() {
    this.logger = new Logger('ErrorLogger');
  }

  /**
   * Get singleton instance
   */
  static getInstance(): ErrorLogger {
    if (!ErrorLogger.instance) {
      ErrorLogger.instance = new ErrorLogger();
    }
    return ErrorLogger.instance;
  }

  /**
   * Log error with context
   */
  logError(
    error: Error,
    context?: ErrorLogContext,
    additionalData?: Record<string, any>,
  ): void {
    const statusCode = context?.statusCode || 500;
    const isServerError = statusCode >= 500;

    const logData = {
      error: {
        name: error.name,
        message: error.message,
        stack: isServerError ? error.stack : undefined,
      },
      context,
      additionalData,
      timestamp: new Date().toISOString(),
    };

    if (isServerError) {
      this.logger.error(
        `${context?.method || 'UNKNOWN'} ${context?.url || 'UNKNOWN'} - ${statusCode}`,
        error.stack,
        logData,
      );
    } else if (statusCode >= 400) {
      this.logger.warn(
        `${context?.method || 'UNKNOWN'} ${context?.url || 'UNKNOWN'} - ${statusCode}`,
        logData,
      );
    } else {
      this.logger.log(
        `${context?.method || 'UNKNOWN'} ${context?.url || 'UNKNOWN'} - ${statusCode}`,
        logData,
      );
    }
  }

  /**
   * Log critical error
   */
  logCritical(error: Error, context?: ErrorLogContext): void {
    this.logger.error(
      `[CRITICAL] ${error.message}`,
      error.stack,
      {
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack,
        },
        context,
        severity: 'critical',
        timestamp: new Date().toISOString(),
      },
    );
  }

  /**
   * Log warning
   */
  logWarning(message: string, context?: ErrorLogContext): void {
    this.logger.warn(message, {
      context,
      severity: 'warning',
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Log info
   */
  logInfo(message: string, data?: Record<string, any>): void {
    this.logger.log(message, {
      data,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Extract context from Fastify request
   */
  extractRequestContext(request: FastifyRequest): ErrorLogContext {
    const user = (request as any).user;

    return {
      requestId: request.id || (request.headers['x-request-id'] as string),
      userId: user?.id,
      email: user?.email,
      ip: request.ip,
      userAgent: request.headers['user-agent'] as string,
      method: request.method,
      url: request.url,
    };
  }

  /**
   * Log database error
   */
  logDatabaseError(
    error: Error,
    operation: string,
    context?: ErrorLogContext,
  ): void {
    this.logger.error(
      `[DATABASE] ${operation} failed: ${error.message}`,
      error.stack,
      {
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack,
        },
        operation,
        context,
        category: 'database',
        timestamp: new Date().toISOString(),
      },
    );
  }

  /**
   * Log external service error
   */
  logExternalServiceError(
    service: string,
    error: Error,
    context?: ErrorLogContext,
  ): void {
    this.logger.error(
      `[EXTERNAL] ${service} error: ${error.message}`,
      error.stack,
      {
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack,
        },
        service,
        context,
        category: 'external_service',
        timestamp: new Date().toISOString(),
      },
    );
  }

  /**
   * Log validation error
   */
  logValidationError(
    errors: Array<{ field: string; message: string }>,
    context?: ErrorLogContext,
  ): void {
    this.logger.warn('[VALIDATION] Validation failed', {
      errors,
      context,
      category: 'validation',
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Log authentication error
   */
  logAuthError(reason: string, context?: ErrorLogContext): void {
    this.logger.warn(`[AUTH] ${reason}`, {
      context,
      category: 'authentication',
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Log authorization error
   */
  logAuthorizationError(
    resource: string,
    action: string,
    context?: ErrorLogContext,
  ): void {
    this.logger.warn(
      `[AUTHZ] Unauthorized attempt to ${action} ${resource}`,
      {
        resource,
        action,
        context,
        category: 'authorization',
        timestamp: new Date().toISOString(),
      },
    );
  }

  /**
   * Format error for structured logging
   */
  formatError(error: Error): Record<string, any> {
    return {
      name: error.name,
      message: error.message,
      stack: process.env.NODE_ENV !== 'production' ? error.stack : undefined,
      timestamp: new Date().toISOString(),
    };
  }
}

/**
 * Export singleton instance
 */
export const errorLogger = ErrorLogger.getInstance();
