import { Injectable, Logger, LogLevel } from '@nestjs/common';
import { FastifyRequest, FastifyReply } from 'fastify';

/**
 * Request log data structure
 */
export interface RequestLogData {
  requestId: string;
  method: string;
  url: string;
  path: string;
  query: Record<string, any>;
  params: Record<string, any>;
  statusCode?: number;
  duration?: number;
  userAgent?: string;
  ip: string;
  userId?: string;
  userEmail?: string;
  contentLength?: number;
  referer?: string;
  timestamp: string;
  correlationId?: string;
  sessionId?: string;
  traceId?: string;
}

/**
 * Request statistics
 */
export interface RequestStats {
  totalRequests: number;
  successRequests: number;
  errorRequests: number;
  averageDuration: number;
  slowRequests: number;
  requestsByStatus: Record<number, number>;
  requestsByEndpoint: Record<string, number>;
}

/**
 * Request Logger Service
 * 
 * Centralized service for logging HTTP requests with correlation IDs
 * Provides structured logging for monitoring and debugging
 */
@Injectable()
export class RequestLoggerService {
  private readonly logger = new Logger(RequestLoggerService.name);
  private readonly stats: RequestStats = {
    totalRequests: 0,
    successRequests: 0,
    errorRequests: 0,
    averageDuration: 0,
    slowRequests: 0,
    requestsByStatus: {},
    requestsByEndpoint: {},
  };

  private readonly slowRequestThreshold = parseInt(
    process.env.SLOW_REQUEST_THRESHOLD || '1000',
    10,
  );
  
  private readonly logLevel: LogLevel = (process.env.REQUEST_LOG_LEVEL as LogLevel) || 'log';
  private readonly logRequestBody = process.env.LOG_REQUEST_BODY === 'true';
  private readonly logResponseBody = process.env.LOG_RESPONSE_BODY === 'true';

  /**
   * Log incoming request
   */
  logRequest(request: FastifyRequest, correlationId?: string): RequestLogData {
    const requestData = this.extractRequestData(request, correlationId);

    // Update stats
    this.stats.totalRequests++;
    this.updateEndpointStats(requestData.path);

    // Log based on environment
    if (process.env.NODE_ENV !== 'production') {
      this.logger.log(
        `→ [${requestData.requestId}] ${requestData.method} ${requestData.path}`,
        {
          correlationId: requestData.correlationId,
          userId: requestData.userId,
          ip: requestData.ip,
        },
      );
    }

    return requestData;
  }

  /**
   * Log response
   */
  logResponse(
    request: FastifyRequest,
    reply: FastifyReply,
    startTime: number,
    requestData: RequestLogData,
  ): void {
    const duration = Date.now() - startTime;
    const statusCode = reply.statusCode;

    // Update request data with response info
    requestData.statusCode = statusCode;
    requestData.duration = duration;

    // Update stats
    this.updateStats(statusCode, duration);

    // Determine log level based on status code
    const logLevel = this.getLogLevelForStatus(statusCode);

    // Log based on status code
    const logMessage = `← [${requestData.requestId}] ${requestData.method} ${requestData.path} ${statusCode} - ${duration}ms`;

    if (statusCode >= 500) {
      this.logger.error(logMessage, this.formatLogData(requestData));
    } else if (statusCode >= 400) {
      this.logger.warn(logMessage, this.formatLogData(requestData));
    } else if (duration > this.slowRequestThreshold) {
      this.logger.warn(
        `⚠️ Slow request: ${logMessage}`,
        this.formatLogData(requestData),
      );
    } else if (process.env.NODE_ENV !== 'production') {
      this.logger.log(logMessage, this.formatLogData(requestData));
    }

    // Log to structured logging service (JSON logs for production)
    if (process.env.NODE_ENV === 'production') {
      this.writeStructuredLog(requestData);
    }
  }

  /**
   * Log error during request processing
   */
  logError(
    error: Error,
    request: FastifyRequest,
    requestData: RequestLogData,
  ): void {
    this.logger.error(
      `✗ [${requestData.requestId}] ${requestData.method} ${requestData.path} - ERROR: ${error.message}`,
      error.stack,
      {
        ...this.formatLogData(requestData),
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack,
        },
      },
    );
  }

  /**
   * Extract request data from Fastify request
   */
  private extractRequestData(
    request: FastifyRequest,
    correlationId?: string,
  ): RequestLogData {
    const user = (request as any).user;
    const requestId = request.id || (request.headers['x-request-id'] as string);

    return {
      requestId,
      correlationId: correlationId || requestId,
      method: request.method,
      url: request.url,
      path: this.extractPath(request.url),
      query: request.query as Record<string, any>,
      params: request.params as Record<string, any>,
      userAgent: request.headers['user-agent'] as string,
      ip: request.ip,
      userId: user?.id,
      userEmail: user?.email,
      contentLength: parseInt(request.headers['content-length'] as string, 10) || 0,
      referer: request.headers.referer as string,
      timestamp: new Date().toISOString(),
      traceId: request.headers['x-trace-id'] as string,
      sessionId: request.headers['x-session-id'] as string,
    };
  }

  /**
   * Extract path from URL (without query params)
   */
  private extractPath(url: string): string {
    const questionMarkIndex = url.indexOf('?');
    return questionMarkIndex !== -1 ? url.substring(0, questionMarkIndex) : url;
  }

  /**
   * Format log data for output
   */
  private formatLogData(requestData: RequestLogData): Record<string, any> {
    return {
      requestId: requestData.requestId,
      correlationId: requestData.correlationId,
      method: requestData.method,
      path: requestData.path,
      statusCode: requestData.statusCode,
      duration: requestData.duration,
      userId: requestData.userId,
      ip: requestData.ip,
      timestamp: requestData.timestamp,
      ...(requestData.traceId && { traceId: requestData.traceId }),
      ...(requestData.sessionId && { sessionId: requestData.sessionId }),
    };
  }

  /**
   * Write structured log for production
   */
  private writeStructuredLog(requestData: RequestLogData): void {
    const structuredLog = {
      '@timestamp': requestData.timestamp,
      level: this.getLogLevelForStatus(requestData.statusCode || 500),
      message: `${requestData.method} ${requestData.path}`,
      context: 'RequestLogger',
      request: {
        id: requestData.requestId,
        correlationId: requestData.correlationId,
        method: requestData.method,
        path: requestData.path,
        statusCode: requestData.statusCode,
        duration: requestData.duration,
        ip: requestData.ip,
        userAgent: requestData.userAgent,
        referer: requestData.referer,
        contentLength: requestData.contentLength,
      },
      user: requestData.userId
        ? {
            id: requestData.userId,
            email: requestData.userEmail,
          }
        : undefined,
      tracing: {
        traceId: requestData.traceId,
        sessionId: requestData.sessionId,
      },
      performance: {
        duration: requestData.duration,
        slow: requestData.duration && requestData.duration > this.slowRequestThreshold,
      },
    };

    // In production, this would be written to a structured logging service
    // For now, we write to console as JSON
    console.log(JSON.stringify(structuredLog));
  }

  /**
   * Get log level based on status code
   */
  private getLogLevelForStatus(statusCode: number): string {
    if (statusCode >= 500) return 'error';
    if (statusCode >= 400) return 'warn';
    if (statusCode >= 300) return 'log';
    return 'log';
  }

  /**
   * Update statistics
   */
  private updateStats(statusCode: number, duration: number): void {
    // Update status code stats
    this.stats.requestsByStatus[statusCode] =
      (this.stats.requestsByStatus[statusCode] || 0) + 1;

    // Update success/error stats
    if (statusCode >= 200 && statusCode < 400) {
      this.stats.successRequests++;
    } else {
      this.stats.errorRequests++;
    }

    // Update slow request stats
    if (duration > this.slowRequestThreshold) {
      this.stats.slowRequests++;
    }

    // Update average duration
    this.stats.averageDuration =
      (this.stats.averageDuration * (this.stats.totalRequests - 1) + duration) /
      this.stats.totalRequests;
  }

  /**
   * Update endpoint statistics
   */
  private updateEndpointStats(path: string): void {
    this.stats.requestsByEndpoint[path] =
      (this.stats.requestsByEndpoint[path] || 0) + 1;
  }

  /**
   * Get current statistics
   */
  getStats(): RequestStats {
    return { ...this.stats };
  }

  /**
   * Reset statistics
   */
  resetStats(): void {
    this.stats.totalRequests = 0;
    this.stats.successRequests = 0;
    this.stats.errorRequests = 0;
    this.stats.averageDuration = 0;
    this.stats.slowRequests = 0;
    this.stats.requestsByStatus = {};
    this.stats.requestsByEndpoint = {};
  }

  /**
   * Get top endpoints by request count
   */
  getTopEndpoints(limit: number = 10): Array<{ path: string; count: number }> {
    return Object.entries(this.stats.requestsByEndpoint)
      .sort(([, a], [, b]) => b - a)
      .slice(0, limit)
      .map(([path, count]) => ({ path, count }));
  }

  /**
   * Log request body (sanitized)
   */
  logRequestBody(requestId: string, body: any): void {
    if (!this.logRequestBody || !body) return;

    const sanitizedBody = this.sanitizeData(body);
    this.logger.debug(`[${requestId}] Request Body:`, sanitizedBody);
  }

  /**
   * Log response body (sanitized)
   */
  logResponseBody(requestId: string, body: any): void {
    if (!this.logResponseBody || !body) return;

    const sanitizedBody = this.sanitizeData(body);
    this.logger.debug(`[${requestId}] Response Body:`, sanitizedBody);
  }

  /**
   * Sanitize sensitive data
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
      'authorization',
      'cookie',
    ];

    if (typeof data !== 'object') return data;

    const sanitized = Array.isArray(data) ? [...data] : { ...data };

    for (const key in sanitized) {
      if (sensitiveFields.some((field) => key.toLowerCase().includes(field))) {
        sanitized[key] = '***REDACTED***';
      } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
        sanitized[key] = this.sanitizeData(sanitized[key]);
      }
    }

    return sanitized;
  }
}
