import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { FastifyRequest, FastifyReply } from 'fastify';

/**
 * Request Context Middleware
 * 
 * Adds request tracking and context information to all requests
 * This context can be used by error handlers and logging
 */
@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  private readonly logger = new Logger(RequestContextMiddleware.name);

  use(req: FastifyRequest['raw'], res: FastifyReply['raw'], next: () => void) {
    const startTime = Date.now();
    
    // Generate or use existing request ID
    const requestId = (req as any).id || 
      req.headers['x-request-id'] || 
      `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Attach request ID to request object for easy access
    (req as any).requestId = requestId;

    // Log request start in development
    if (process.env.NODE_ENV !== 'production') {
      this.logger.debug(`[${requestId}] → ${req.method} ${req.url}`);
    }

    // Track response completion
    res.on('finish', () => {
      const duration = Date.now() - startTime;
      const statusCode = res.statusCode;

      // Log based on status code
      if (statusCode >= 500) {
        this.logger.error(
          `[${requestId}] ← ${req.method} ${req.url} ${statusCode} - ${duration}ms`,
        );
      } else if (statusCode >= 400) {
        this.logger.warn(
          `[${requestId}] ← ${req.method} ${req.url} ${statusCode} - ${duration}ms`,
        );
      } else if (process.env.NODE_ENV !== 'production') {
        this.logger.debug(
          `[${requestId}] ← ${req.method} ${req.url} ${statusCode} - ${duration}ms`,
        );
      }
    });

    next();
  }
}
