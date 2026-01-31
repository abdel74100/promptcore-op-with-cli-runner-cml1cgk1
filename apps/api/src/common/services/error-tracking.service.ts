import { Injectable, Logger } from '@nestjs/common';
import { FastifyRequest } from 'fastify';

export interface ErrorContext {
  requestId?: string;
  userId?: string;
  userEmail?: string;
  ip?: string;
  userAgent?: string;
  url?: string;
  method?: string;
  body?: any;
  query?: any;
  params?: any;
  headers?: Record<string, string | string[]>;
}

export interface ErrorReport {
  error: Error;
  context: ErrorContext;
  timestamp: Date;
  environment: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

/**
 * Error Tracking Service
 * 
 * Centralized service for error tracking, logging, and reporting
 * Can be integrated with external services like Sentry, DataDog, etc.
 */
@Injectable()
export class ErrorTrackingService {
  private readonly logger = new Logger(ErrorTrackingService.name);
  private readonly isProduction = process.env.NODE_ENV === 'production';
  private readonly sentryDsn = process.env.SENTRY_DSN;

  /**
   * Track an error with full context
   */
  trackError(error: Error, context: ErrorContext, severity: ErrorReport['severity'] = 'medium') {
    const errorReport: ErrorReport = {
      error,
      context,
      timestamp: new Date(),
      environment: process.env.NODE_ENV || 'development',
      severity,
    };

    // Log to console/file
    this.logError(errorReport);

    // Send to external service in production
    if (this.isProduction && this.sentryDsn) {
      this.sendToExternalService(errorReport);
    }

    // Store in database for analytics (optional)
    this.storeErrorMetrics(errorReport);
  }

  /**
   * Track error from HTTP request
   */
  trackHttpError(error: Error, request: FastifyRequest, severity: ErrorReport['severity'] = 'medium') {
    const context = this.extractRequestContext(request);
    this.trackError(error, context, severity);
  }

  /**
   * Extract context from Fastify request
   */
  private extractRequestContext(request: FastifyRequest): ErrorContext {
    const user = (request as any).user;
    
    return {
      requestId: request.id || (request.headers['x-request-id'] as string),
      userId: user?.id,
      userEmail: user?.email,
      ip: request.ip,
      userAgent: request.headers['user-agent'] as string,
      url: request.url,
      method: request.method,
      body: this.sanitizeData(request.body),
      query: request.query,
      params: request.params,
      headers: this.sanitizeHeaders(request.headers as Record<string, string | string[]>),
    };
  }

  /**
   * Log error with appropriate level
   */
  private logError(report: ErrorReport) {
    const { error, context, severity } = report;
    
    const logData = {
      name: error.name,
      message: error.message,
      stack: error.stack,
      severity,
      context: {
        requestId: context.requestId,
        userId: context.userId,
        url: context.url,
        method: context.method,
        ip: context.ip,
      },
    };

    switch (severity) {
      case 'critical':
        this.logger.error(`[CRITICAL] ${error.message}`, error.stack, logData);
        break;
      case 'high':
        this.logger.error(`[HIGH] ${error.message}`, error.stack, logData);
        break;
      case 'medium':
        this.logger.warn(`[MEDIUM] ${error.message}`, logData);
        break;
      case 'low':
        this.logger.log(`[LOW] ${error.message}`, logData);
        break;
    }
  }

  /**
   * Send error to external tracking service (Sentry, etc.)
   */
  private sendToExternalService(report: ErrorReport) {
    try {
      // Integration with external services would go here
      // For now, we'll just log that we would send it
      if (this.sentryDsn) {
        this.logger.debug('Would send to Sentry:', {
          dsn: this.sentryDsn.substring(0, 20) + '...',
          errorName: report.error.name,
        });
      }
    } catch (error) {
      this.logger.error('Failed to send error to external service', error);
    }
  }

  /**
   * Store error metrics for analytics
   */
  private storeErrorMetrics(report: ErrorReport) {
    try {
      // Store aggregated metrics in database or metrics service
      // This could be used for dashboards and alerting
      const metrics = {
        errorType: report.error.name,
        severity: report.severity,
        timestamp: report.timestamp,
        userId: report.context.userId,
        endpoint: `${report.context.method} ${report.context.url}`,
      };

      this.logger.debug('Error metrics:', metrics);
    } catch (error) {
      this.logger.error('Failed to store error metrics', error);
    }
  }

  /**
   * Sanitize sensitive data from request body
   */
  private sanitizeData(data: any): any {
    if (!data) return data;

    const sensitiveFields = [
      'password',
      'token',
      'secret',
      'apiKey',
      'api_key',
      'creditCard',
      'credit_card',
      'ssn',
      'cvv',
    ];

    const sanitized = { ...data };

    for (const field of sensitiveFields) {
      if (field in sanitized) {
        sanitized[field] = '***REDACTED***';
      }
    }

    return sanitized;
  }

  /**
   * Sanitize sensitive headers
   */
  private sanitizeHeaders(headers: Record<string, string | string[]>): Record<string, string | string[]> {
    const sanitized = { ...headers };
    const sensitiveHeaders = ['authorization', 'cookie', 'x-api-key'];

    for (const header of sensitiveHeaders) {
      if (header in sanitized) {
        sanitized[header] = '***REDACTED***';
      }
    }

    return sanitized;
  }

  /**
   * Get error severity based on HTTP status code
   */
  getSeverityFromStatusCode(statusCode: number): ErrorReport['severity'] {
    if (statusCode >= 500) return 'critical';
    if (statusCode >= 400 && statusCode < 500) return 'medium';
    return 'low';
  }

  /**
   * Check if error should be tracked
   */
  shouldTrackError(error: Error, statusCode?: number): boolean {
    // Don't track client errors in production unless they're important
    if (statusCode && statusCode >= 400 && statusCode < 500) {
      // Track authentication and authorization errors
      if (statusCode === 401 || statusCode === 403) return true;
      
      // Track validation errors in development
      if (!this.isProduction) return true;
      
      return false;
    }

    // Always track server errors
    return true;
  }
}
