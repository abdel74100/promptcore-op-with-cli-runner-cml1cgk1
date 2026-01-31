import { Injectable, Logger } from '@nestjs/common';

/**
 * Error context interface
 */
export interface ErrorContext {
  requestId?: string;
  userId?: string;
  method?: string;
  url?: string;
  ip?: string;
  userAgent?: string;
  timestamp?: string;
  [key: string]: any;
}

/**
 * Error Reporter Service
 * 
 * Centralized service for error reporting and logging
 * Can be extended to integrate with external error tracking services
 * like Sentry, Datadog, New Relic, etc.
 */
@Injectable()
export class ErrorReporterService {
  private readonly logger = new Logger(ErrorReporterService.name);

  /**
   * Report a critical error
   */
  reportCriticalError(
    error: Error,
    context?: ErrorContext,
    additionalData?: Record<string, any>,
  ): void {
    this.logger.error(
      `Critical Error: ${error.message}`,
      {
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack,
        },
        context,
        additionalData,
        severity: 'critical',
      },
    );

    // In production, send to external monitoring service
    if (process.env.NODE_ENV === 'production') {
      this.sendToExternalService('critical', error, context, additionalData);
    }
  }

  /**
   * Report a warning
   */
  reportWarning(
    message: string,
    context?: ErrorContext,
    additionalData?: Record<string, any>,
  ): void {
    this.logger.warn(message, {
      context,
      additionalData,
      severity: 'warning',
    });

    // In production, send to external monitoring service
    if (process.env.NODE_ENV === 'production') {
      this.sendToExternalService('warning', new Error(message), context, additionalData);
    }
  }

  /**
   * Report an informational event
   */
  reportInfo(
    message: string,
    context?: ErrorContext,
    additionalData?: Record<string, any>,
  ): void {
    this.logger.log(message, {
      context,
      additionalData,
      severity: 'info',
    });
  }

  /**
   * Report a business error (non-critical)
   */
  reportBusinessError(
    error: Error,
    context?: ErrorContext,
    additionalData?: Record<string, any>,
  ): void {
    this.logger.warn(
      `Business Error: ${error.message}`,
      {
        error: {
          name: error.name,
          message: error.message,
        },
        context,
        additionalData,
        severity: 'business',
      },
    );
  }

  /**
   * Report a validation error
   */
  reportValidationError(
    errors: any[],
    context?: ErrorContext,
  ): void {
    this.logger.warn(
      'Validation Error',
      {
        errors,
        context,
        severity: 'validation',
      },
    );
  }

  /**
   * Report a database error
   */
  reportDatabaseError(
    error: Error,
    operation: string,
    context?: ErrorContext,
  ): void {
    this.logger.error(
      `Database Error during ${operation}: ${error.message}`,
      {
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack,
        },
        operation,
        context,
        severity: 'database',
      },
    );

    // Database errors are critical in production
    if (process.env.NODE_ENV === 'production') {
      this.sendToExternalService('critical', error, context, { operation });
    }
  }

  /**
   * Report an external service error
   */
  reportExternalServiceError(
    service: string,
    error: Error,
    context?: ErrorContext,
  ): void {
    this.logger.error(
      `External Service Error (${service}): ${error.message}`,
      {
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack,
        },
        service,
        context,
        severity: 'external',
      },
    );

    // External service errors should be monitored
    if (process.env.NODE_ENV === 'production') {
      this.sendToExternalService('error', error, context, { service });
    }
  }

  /**
   * Send error to external monitoring service
   * Override this method to integrate with your preferred service
   */
  private sendToExternalService(
    severity: string,
    error: Error,
    context?: ErrorContext,
    additionalData?: Record<string, any>,
  ): void {
    // Example: Integration with Sentry
    // if (process.env.SENTRY_DSN) {
    //   Sentry.captureException(error, {
    //     level: severity as Severity,
    //     tags: {
    //       requestId: context?.requestId,
    //       userId: context?.userId,
    //     },
    //     extra: {
    //       ...context,
    //       ...additionalData,
    //     },
    //   });
    // }

    // For now, just log that we would send to external service
    this.logger.debug(
      `Would send to external monitoring service: ${severity} - ${error.message}`,
    );
  }

  /**
   * Get error statistics
   * Useful for monitoring dashboards
   */
  getErrorStatistics(): Record<string, any> {
    // This would typically query a time-series database or cache
    // For now, return a placeholder
    return {
      message: 'Error statistics would be retrieved from monitoring service',
      timestamp: new Date().toISOString(),
    };
  }
}
