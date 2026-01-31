import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { FastifyRequest, FastifyReply } from 'fastify';
import { randomUUID } from 'crypto';

/**
 * Correlation ID Middleware
 * 
 * Ensures every request has a unique correlation ID for tracking across services
 * Supports distributed tracing by preserving correlation IDs from upstream services
 */
@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  private readonly logger = new Logger(CorrelationIdMiddleware.name);
  private readonly headerName = 'x-correlation-id';
  private readonly requestIdHeader = 'x-request-id';

  use(req: FastifyRequest['raw'], res: FastifyReply['raw'], next: () => void) {
    // Check for existing correlation ID from upstream services
    const existingCorrelationId = req.headers[this.headerName] as string;
    const existingRequestId = req.headers[this.requestIdHeader] as string;
    
    // Generate or use existing correlation ID
    const correlationId = existingCorrelationId || this.generateCorrelationId();
    
    // Generate or use existing request ID
    const requestId = existingRequestId || 
                      (req as any).id || 
                      this.generateRequestId();

    // Attach IDs to request object for easy access throughout the application
    (req as any).correlationId = correlationId;
    (req as any).requestId = requestId;

    // Set response headers to include both IDs
    res.setHeader(this.headerName, correlationId);
    res.setHeader(this.requestIdHeader, requestId);

    // Log correlation ID assignment in debug mode
    if (process.env.LOG_LEVEL === 'debug') {
      this.logger.debug(
        `[${correlationId}] Request ${requestId} - ${req.method} ${req.url}`,
      );
    }

    next();
  }

  /**
   * Generate a new correlation ID
   * Uses UUID v4 for globally unique identifiers
   */
  private generateCorrelationId(): string {
    return `corr_${randomUUID()}`;
  }

  /**
   * Generate a new request ID
   * Shorter format for request-specific tracking
   */
  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
  }
}
