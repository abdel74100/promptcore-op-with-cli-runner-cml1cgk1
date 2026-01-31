import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { FastifyRequest, FastifyReply } from 'fastify';

/**
 * Middleware for early error detection and handling
 * Catches errors that occur before route handlers
 */
@Injectable()
export class ErrorHandlingMiddleware implements NestMiddleware {
  private readonly logger = new Logger(ErrorHandlingMiddleware.name);

  use(req: FastifyRequest['raw'], res: FastifyReply['raw'], next: () => void) {
    // Add error event listener to request
    req.on('error', (error) => {
      this.logger.error('Request error:', error);
    });

    // Add error event listener to response
    res.on('error', (error) => {
      this.logger.error('Response error:', error);
    });

    next();
  }
}
