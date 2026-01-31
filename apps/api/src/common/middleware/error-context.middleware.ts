import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { FastifyRequest, FastifyReply } from 'fastify';

/**
 * Error Context Middleware
 * 
 * Adds error tracking context to the request object
 * Useful for correlating errors across the request lifecycle
 */
@Injectable()
export class ErrorContextMiddleware implements NestMiddleware {
  private readonly logger = new Logger(ErrorContextMiddleware.name);

  use(req: FastifyRequest['raw'], res: FastifyReply['raw'], next: () => void) {
    // Add error context to request
    const errorContext = {
      timestamp: new Date().toISOString(),
      requestId: (req as any).id || Math.random().toString(36).substr(2, 9),
      path: (req as any).url,
      method: (req as any).method,
      ip: (req as any).ip || (req as any).socket?.remoteAddress,
      userAgent: (req as any).headers?.['user-agent'],
    };

    // Attach to request for use in filters
    (req as any).errorContext = errorContext;

    next();
  }
}
